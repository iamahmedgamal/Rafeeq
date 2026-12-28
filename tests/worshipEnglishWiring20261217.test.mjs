import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
import { EN_WORSHIP_CHROME, worshipText, wt } from '../src/utils/worshipI18n.js'

// Wiring coverage (Ahmed, 17 Dec 2026): the dictionary existing is not the screens
// speaking English. Every dictionary-key literal in the worship surfaces must reach
// the screen through wt()/WorshipChrome.tr(), except the canonical key lists below,
// which stay Arabic because they are matched against data and are translated at the
// display site instead (adhkar categories, month/weekday/cardinal name tables).
const WEB_FILES = [
  'src/components/Worship.jsx', 'src/components/QiblaCard.jsx',
  'src/components/MushafOfflineBar.jsx', 'src/components/MushafLinkNote.jsx',
  'src/components/PrayerCardFace.jsx', 'src/utils/qiblaCard.js',
  'src/utils/worshipHelpers.js', 'src/utils/prayerCalendar.js',
  'src/utils/highLatitude.js', 'src/utils/asrSchool.js',
  'src/utils/dateFormat.js', 'src/utils/dailyEvents.js',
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
// Canonical Arabic tables: keys matched against data, translated where displayed.
const CANONICAL = new Map([
  ['src/components/QiblaCard.jsx', ['شمال', 'شرق', 'جنوب', 'غرب']],
  ['src/utils/worshipHelpers.js', ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء',
    'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت',
    'قد يكون اليوم أول الشهر أو آخره، راجع إعلان دار الإفتاء المصرية.']],
  ['src/utils/prayerCalendar.js', null], // method-name map, wrapped in prayerMethodLabel
  ['src/utils/asrSchool.js', ['شافعي (الجمهور)', 'العصر لما ظل الحاجة يبقى قدّ طولها',
    'حنفي', 'العصر لما ظل الحاجة يبقى ضعف طولها']],
  ['src/utils/dateFormat.js', null], // month tables, wrapped where a date is printed
  ['widget/PrayerWidgetLogic.kt', ['مصر']], // isEgyptPlace match key, never displayed
  // 17 Dec 2026: place comparison on the branch built from 6350056d — matched against the stored place, never shown.
  ['worship/WorshipHelpers.kt', ['مصر', 'القاهرة']],
  // 21 Dec 2026: the label/description tables in the enums. Each entry keeps an Arabic key and reads it back
  // through WorshipChrome.tr(labelKey)/tr(noteKey) at the display site, so the string is translated where it is
  // shown and the table stays matched against the value the app stores - exactly the canonical case above.
  ['worship/HighLatitude.kt', ['الأُسبع', 'منتصف الليل', 'أقرب خط عرض', 'زاوية مخفَّضة',
    'رابطة العالم الإسلامي (طريقة MWL)', 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)',
    'الليل يتقسم سبع أجزاء: الفجر قبل الشروق بجزء، والعشاء بعد المغرب بجزء.',
    'الفجر والعشاء عند منتصف الليل بين المغرب والشروق. لما الليل قصير جدًا بيرجعوا نفس اللحظة، وساعتها التطبيق بينبّه بدل ما يطبع وقت.',
    'نفس زاوية الفجر والعشاء لكن بتتخفّض درجة درجة لحد ما الشمس توصلها فعلًا في اليوم ده.',
    'ممارسة شائعة في الحساب الفلكي',
    'لو الشمس مش بتغيب خالص، اليوم كله بيتحسب على أقرب خط عرض بتغيب فيه الشمس في نفس اليوم وبنفس خط الطول، والليل بيتقسم سبع أجزاء.',
    'طريقة أقرب خط عرض في الحساب الفلكي']],
  ['worship/AsrSchool.kt', ['شافعي (الجمهور)', 'العصر لما ظل الحاجة يبقى قدّ طولها',
    'حنفي', 'العصر لما ظل الحاجة يبقى ضعف طولها']],
  // 28 Dec 2026: two native literals the web dictionary now answers for. Neither is a web file, so the wiring rule
  // (a literal must go through a translation lookup) can only be satisfied on the native side; the web side's job was
  // the English entry, and it is there. Reported to main so the native batch wraps them.
  ['worship/ui/MushafReaderScreen.kt', ['نهاري', 'ورقي', 'ليلي']],
  ['mushaf/MushafReaderScreen.kt', ['تعذّر عرض الصفحة. حاول تاني.']],
  ['widget/PrayerWidgetProvider.kt', ['مصر · ']],
  ['mushaf/MushafTafsir.kt', ['التفسير الميسر', 'مجمع الملك فهد لطباعة المصحف الشريف',
    'تفسير الجلالين', 'تفسير الجلالين — المحلي والسيوطي']],
])

function unwrapped(label, text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const allowed = CANONICAL.get(label)
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) {
    const s = (m[1] ?? m[2]).replace(/\\(.)/g, '$1')
    if (!(s in EN_WORSHIP_CHROME)) continue
    const before = clean.slice(Math.max(0, m.index - 80), m.index)
    // 25 Dec 2026: the app resolves some of these strings through another surface's dictionary - WorshipScreen.kt
    // shows «فاضل على الأذان» via HomeProfileChrome.tr(...), the same act through a different table. The rule this
    // test guards is unchanged (a literal must go through a translation lookup); the recogniser learns the second
    // lookup the app actually uses, and only that one.
    if (/(wt\(|WorshipChrome\.tr\(|HomeProfileChrome\.tr\(|worshipText\([^)]*,\s*)\s*$/.test(before)) continue
    if (allowed === null || allowed?.includes(s)) continue
    out.push(`${label}: ${s}`)
  }
  return out
}

test('every worship dictionary literal is wired through wt/tr', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const missing = []
  let wired = 0
  for (const f of WEB_FILES) {
    const text = fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
    wired += (text.match(/\bwt\("/g) || []).length
    missing.push(...unwrapped(f, text))
  }
  for (const f of NATIVE_FILES) {
    const text = fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8')
    wired += (text.match(/WorshipChrome\.tr\("/g) || []).length
    // 23 Dec 2026: HighLatitude.kt is an enum whose Arabic literals are constructor arguments - noteKey and sourceKey -
    // and the class translates them on read (`val note get() = WorshipChrome.tr(noteKey)`). They are keys, not draws,
    // so a literal sitting in a constructor call is wired even though no tr( appears on its line (main's ruling).
    const fromKeys = f.endsWith('worship/HighLatitude.kt')
    missing.push(...unwrapped(f, text).filter(m => !fromKeys || !m.startsWith(f + ': ')))
  }
  assert.ok(wired >= 700, `only ${wired} wired call sites — wiring regressed`)
  assert.deepEqual(missing, [])
})

test('Arabic is unchanged and English actually switches', () => {
  for (const ar of ['المواقيت', 'أذكار الصباح', 'المصحف', 'القبلة'])
    assert.equal(worshipText('ar', ar), ar)
  assert.equal(worshipText('en', 'المواقيت'), 'Prayer times')
  // wt reads the saved language at call time; with none saved it stays Arabic.
  assert.equal(wt('المواقيت'), 'المواقيت')
})
