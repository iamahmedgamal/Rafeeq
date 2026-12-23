import { assertMirror } from './helpers/nativeDictionaryMirror.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
import { EN_PRO_TRAVEL_CHROME, proTravelText } from '../src/utils/proTravelI18n.js'
import { EN_TRANSIT_SERVICES_CHROME } from '../src/utils/transitServicesI18n.js'

// Pro + travel/abroad + util-error chrome coverage (Ahmed, 17 Dec 2026): every
// Arabic UI string in the Pro chrome, the travel/abroad chrome and the util
// error texts — web and native — must have an English entry, either in this
// dictionary or in the trEn dictionary the travel screens already use.
// Out of scope by decision: server-stored values (ticket kind, request body,
// support-email body), regexes, the HamzaFix normalisation word list, and
// visa/embassy data content (names, addresses, guide rows from data files).
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/ProGate.jsx', 'src/components/ProLimitCard.jsx',
  'src/components/ProUpsell.jsx', 'src/components/SubscriptionCard.jsx',
  'src/components/Abroad.jsx', 'src/components/VisaGuide.jsx',
  'src/components/EmbassySelector.jsx', 'src/components/LocalGold.jsx',
  'src/utils/proCopy.js', 'src/utils/paymentDuplicateText.js',
  'src/utils/failureText.js', 'src/utils/planPricing.js', 'src/utils/proLogic.js',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_MISSING = !fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
// The native half lives in a sibling checkout that is not always present next to this repo. When it is absent the
// test says so and skips, instead of passing on the web half alone or crashing the whole file.
const SKIP_NATIVE = 'the native-widgets checkout is not next to this repo, so the native half is not checked'
const nativeDir = d => NATIVE_MISSING ? [] : fs.readdirSync(new URL(`${NATIVE_ROOT}/${d}/`, import.meta.url), { recursive: true })
  .filter(f => String(f).endsWith('.kt')).map(f => `${d}/${f}`)
const NATIVE_FILES = [
  'util/FailureText.kt', ...nativeDir('pro'), ...nativeDir('abroad'), 'lanes/AbroadLane.kt',
]
// Stored/server values and regexes: never display chrome, never translated.
// 23 Dec 2026: these three are not chrome. AbroadLane.kt's input filter rewrites what a person types on an Arabic
// keyboard into 0-9 and '.', and every formatter in that file pins Locale.US - nothing here is drawn on a screen, so
// there is no English to give it (main's ruling, after the app's own note on the filter).
const INPUT_FILTER_CHARS = new Set(['٠', '٩', '٫'])
const EXCLUDED = new Set([
  'تفعيل برو', 'طلب تفعيل Pro', 'تاريخ التحويل ', 'صورة التحويل ', ' ك.ب)',
  'رقم الطلب: ${j.requestId}\\nالحساب المحول منه: ${payerAccount.trim()}\\nالباقة: ${planDetails.label} (${amountVal} ${currencyVal})',
  'الحساب المحول منه (${methodLabel}): ${accountLine}',
  'الباقة المطلوبة: ${planDetails.label} (${amountVal})',
  'إيميل حسابي في تطبيق رفيق: ${u.email}',
  'معرف الحساب (UID): ${u.uid}',
  'مرفق صورة إيصال التحويل للتفعيل.',
  '[Rafeeq Pro] إثبات دفع باقة ${planDetails.label} (${amountVal})',
  '${u.email} (اكتب هنا رقم/حساب إنستا باي المحول منه)',
  '(اكتب هنا حساب إنستا باي أو الرقم المحول منه)',
  '${planDetails.egp} ج.م',
  'منصة أبنائنا', // source proper name in a footer-drop filter, never rendered as chrome
])
const isRegex = s => s.includes('\\u06') || s.includes('غير معروف') && s.includes('unknown')
const isFragment = s =>
  s.startsWith(')}') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

// trEn dictionary keys (EN_UI inside i18nContent.js) count as covered: the
// travel screens were already wired through trEn before this dictionary.
const i18nContent = fs.readFileSync(new URL('../src/utils/i18nContent.js', import.meta.url), 'utf8')
const trEnKeys = new Set([...i18nContent.matchAll(/["']([^"'\n]*[\u0600-\u06FF][^"'\n]*)["']\s*:/g)].map(m => norm(m[1])))

function literals(text, jsx = false) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  const out = []
  for (const line of clean.split('\n')) {
    // Inline bilingual ternaries / ar-en pairs already carry their English.
    if (/en \?|en\?|lang===|lang ===|en: |ar: |\[lang ===/.test(line)) continue
    if (/^\s*\w+: \['[^']*[\u0600-\u06FF][^']*', '[A-Za-z]/.test(line)) continue // paymentLabels pairs
    for (const m of line.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
      const s = m[1] ?? m[2] ?? m[3]
      if (ARABIC.test(s)) out.push(unesc(s))
    }
    if (jsx) for (const m of line.matchAll(/>([^<>{}]+)</g)) {
      const s = m[1].trim()
      if (ARABIC.test(s) && s.length > 1 && !/["'`()]/.test(s)) out.push(unesc(s))
    }
  }
  return out
}

test('every Pro/travel/util-error chrome string in web + native has an English entry', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const dictNorm = new Set([
    ...Object.keys(EN_PRO_TRAVEL_CHROME).map(norm),
    ...Object.keys(EN_TRANSIT_SERVICES_CHROME).map(norm),
    ...trEnKeys,
  ])
  const missing = []
  let checked = 0
  const scan = (label, text) => {
    for (const s of new Set(literals(text, label.endsWith('.jsx')))) {
      if (EXCLUDED.has(s) || isFragment(s) || isRegex(s) || INPUT_FILTER_CHARS.has(s)) continue
      checked += 1
      if (!dictNorm.has(norm(s))) missing.push(`${label}: ${s}`)
    }
  }
  for (const f of WEB_FILES) scan(f, fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))
  for (const f of NATIVE_FILES) scan(f, fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8'))
  assert.ok(checked >= 250, `only ${checked} chrome strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_PRO_TRAVEL_CHROME)
  assert.ok(entries.length >= 262, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder {${m[1]}}: ${ar}`)
  }
  assert.equal(proTravelText('en', 'الباقات'), 'Plans')
  assert.equal(proTravelText('ar', 'الباقات'), 'الباقات')
  assert.equal(proTravelText('en', 'ناقصك {points} نقطة', { points: 5 }), 'You need 5 more points')
  assert.equal(proTravelText('en', 'سفر وفلوس'), 'Travel and money')
})

test('native mirror carries the same entries as the web dictionary', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const kt = fs.readFileSync(new URL(`${NATIVE_ROOT}/i18n/ProTravelChrome.kt`, import.meta.url), 'utf8')
  const pairs = [...kt.matchAll(/^\s+"((?:[^"\\]|\\.)*)" to "((?:[^"\\]|\\.)*)",$/gm)]
    .map(m => [unesc(m[1]), unesc(m[2])])
    // A count is not a guard: the two dictionaries are compared entry by entry, in both directions, and a missing
  // key is named (23 Dec 2026).
  // The Play plans sheet is web only: ProGate.jsx, RewardsCenter.jsx and SubscriptionCard.jsx have no file in the
  // native tree, so this string has no native counterpart to mirror (23 Dec 2026).
  const WEB_ONLY = new Set([
    'مش قادرين نقرا باقات جوجل بلاي دلوقتي. اقفل الخانة وافتحها تاني، أو استخدم جوجل بلاي مباشرة.',
  ])
  assertMirror(assert, pairs, EN_PRO_TRAVEL_CHROME, { webOnlyAllowed: WEB_ONLY })
})

test('wiring: display sites call the dictionary, stored values stay Arabic', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')
  const readNative = f => fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8')
  assert.match(read('src/components/ProGate.jsx'), /pt\('ميزة رفيق Pro'\)/)
  assert.match(read('src/components/SubscriptionCard.jsx'), /pt\('الباقات'\)/)
  assert.match(readNative('lanes/AbroadLane.kt'), /ProTravelChrome\.tr\("سفر وفلوس"\)/)
  assert.match(readNative('pro/ProManual.kt'), /const val KIND = "تفعيل برو"/)
  assert.ok(!/const val \w+ = ProTravelChrome/.test(
    NATIVE_FILES.map(readNative).join('\n')), 'const val cannot hold a tr() call')
})
