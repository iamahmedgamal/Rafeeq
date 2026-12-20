import test from 'node:test'
import assert from 'node:assert/strict'
import { ANDROID_ROOT, NO_NATIVE, androidSurface, webSurface } from './_nativeEnglish.mjs'
import fs from 'node:fs'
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
    if (ARABIC.test(s)) out.push(s)
  }
  // JSX text nodes only in .jsx files: in Kotlin, `-> x < y` is not a text node.
  for (const m of jsx ? clean.matchAll(/>([^<>{}]+)</g) : []) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1 && !/["'`()]/.test(s)) out.push(s) // code between > and < (Kotlin -> tr("…") <) is not JSX text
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

test('web worship surface: every key its display code asks for has English', () => {
  const { missing } = webSurface(['worshipText'], { lookups: 200, keys: 170 })
  assert.deepEqual(missing, [])
})

test('Android worship surface: every key its display code asks for has English, read from Kotlin', { skip: ANDROID_ROOT ? false : NO_NATIVE }, () => {
  const { problems } = androidSurface('WorshipChrome', { lookups: 280, keys: 220 })
  assert.deepEqual(problems, [])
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

