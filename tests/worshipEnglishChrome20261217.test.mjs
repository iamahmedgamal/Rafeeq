import { assertMirror } from './helpers/nativeDictionaryMirror.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
import { EN_WORSHIP_CHROME, worshipText } from '../src/utils/worshipI18n.js'

// Worship chrome coverage (Ahmed, 17 Dec 2026): every Arabic UI string AROUND the
// Quran/adhkar/duas in the worship surfaces — web and native — must have an English
// entry. The Quran/adhkar/dua text itself and surah/reciter/city proper names are
// out of scope by decision; the exclusions below are exactly those, nothing else.
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/Worship.jsx', 'src/components/QiblaCard.jsx',
  'src/components/MushafOfflineBar.jsx', 'src/components/MushafLinkNote.jsx',
  'src/components/PrayerCardFace.jsx',
  'src/utils/qiblaCard.js', 'src/utils/worshipHelpers.js', 'src/utils/adhkarPeriod.js',
  'src/utils/adhkarOrder.js', 'src/utils/prayerCalendar.js', 'src/utils/highLatitude.js',
  'src/utils/asrSchool.js', 'src/utils/dateFormat.js', 'src/utils/dailyEvents.js',
  'src/utils/wirdResume.js', 'src/utils/listenControls.js',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_MISSING = !fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
// The native half lives in a sibling checkout that is not always present next to this repo. When it is absent the
// test says so and skips, instead of passing on the web half alone or crashing the whole file.
const SKIP_NATIVE = 'the native-widgets checkout is not next to this repo, so the native half is not checked'
const NATIVE_FILES = [
  ...(fs.existsSync(new URL(`${NATIVE_ROOT}/worship/ui/`, import.meta.url)) ? fs.readdirSync(new URL(`${NATIVE_ROOT}/worship/ui/`, import.meta.url)) : [])
    .filter(f => f.endsWith('.kt')).map(f => `worship/ui/${f}`),
  'worship/qibla/QiblaScreen.kt', 'worship/qibla/Qibla.kt', 'mushaf/MushafReaderScreen.kt',
  'worship/WorshipHelpers.kt', 'worship/PrayerCalendar.kt', 'worship/WorshipDateFormat.kt',
  'worship/AsrSchool.kt', 'worship/HighLatitude.kt', 'worship/PrayerPicker.kt',
  'worship/KhatmaReminder.kt', 'worship/DhikrCardImage.kt', 'worship/Khatma.kt',
  'mushaf/MushafTafsir.kt', 'mushaf/MushafSettings.kt',
  'widget/PrayerWidgetProvider.kt', 'widget/PrayerWidgetLogic.kt', 'widget/PrayerCountdown.kt',
]
// Not chrome: hamza/letter search-normalization keys, place-matching keys in
// PrayerWidgetLogic.isEgyptPlace (compared, never displayed), and the tasbih
// dhikr texts themselves (the words being counted, which stay Arabic by decision).
const EXCLUDED = new Set([
  'إ', 'أ', 'آ', 'ٱ', 'ا', 'ى', 'ي', 'ة', 'ه', 'ؤ', 'و', 'ئ',
  'محافظة $label',
  'سُبْحَانَ اللَّهِ', 'الْحَمْدُ لِلَّهِ', 'اللَّهُ أَكْبَرُ',
  'لَا إِلَهَ إِلَّا اللَّهُ', 'أَسْتَغْفِرُ اللَّهَ', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ',
])

function literals(text, jsx = false) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const s = m[1] ?? m[2] ?? m[3]
    if (ARABIC.test(s)) out.push(unesc(s))
  }
  // JSX text nodes only in .jsx files: in Kotlin, `-> x < y` is not a text node.
  for (const m of jsx ? clean.matchAll(/>([^<>{}]+)</g) : []) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1 && !/["'`()]/.test(s)) out.push(unesc(s)) // code between > and < (Kotlin -> tr("…") <) is not JSX text
  }
  return out
}
// A fragment of a nested template (unbalanced ${, or a piece starting mid-expression)
// is not a string the user ever sees alone; its full sentence is in the dictionary
// as a {placeholder} template and is asserted by the placeholder test below.
const isFragment = s =>
  s.startsWith(')}') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') || s.includes('\\n') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

test('every worship chrome string in web + native has an English entry', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const dictNorm = new Set(Object.keys(EN_WORSHIP_CHROME).map(norm))
  const missing = []
  let checked = 0
  const scan = (label, text) => {
    for (const s of new Set(literals(text, label.endsWith('.jsx')))) {
      if (EXCLUDED.has(s) || isFragment(s)) continue
      checked += 1
      if (!dictNorm.has(norm(s))) missing.push(`${label}: ${s}`)
    }
  }
  for (const f of WEB_FILES) scan(f, fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))
  for (const f of NATIVE_FILES) scan(f, fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8'))
  assert.ok(checked >= 400, `only ${checked} chrome strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_WORSHIP_CHROME)
  assert.ok(entries.length >= 539, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    // English may drop a placeholder whose Arabic word it absorbs (e.g. a unit
    // noun), but it may never invent one the Arabic template does not supply.
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder {${m[1]}}: ${ar}`)
  }
  assert.equal(worshipText('en', 'المواقيت'), 'Prayer times')
  assert.equal(worshipText('ar', 'المواقيت'), 'المواقيت')
  assert.equal(worshipText('en', 'صفحة {n}', { n: 293 }), 'Page 293')
  assert.equal(worshipText('en', 'أذكار الصباح'), 'Morning adhkar')
})

test('native mirror carries the same entries as the web dictionary', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const kt = fs.readFileSync(new URL(`${NATIVE_ROOT}/i18n/WorshipChrome.kt`, import.meta.url), 'utf8')
  const pairs = [...kt.matchAll(/^\s+"((?:[^"\\]|\\.)*)" to "((?:[^"\\]|\\.)*)",$/gm)]
    .map(m => [unesc(m[1]), unesc(m[2])])
    // A count is not a guard: the two dictionaries are compared entry by entry, in both directions, and a missing
  // key is named (23 Dec 2026).
  // 25 Dec 2026 (main's decision): the web carries the English of the app's RELEASE branch
  // (build-482/transit-icons), and native main is still on the old line. Named per key, and this fails once
  // native main carries the same English, so the exception is deleted the day the branch merges.
  // 28 Dec 2026: both keys are in the web dictionary now, so the exception list is empty - the test says so itself.
  const RELEASE_BRANCH_DRIFT = new Set([])
  assertMirror(assert, pairs, EN_WORSHIP_CHROME, { valueDriftAllowed: RELEASE_BRANCH_DRIFT })
})
