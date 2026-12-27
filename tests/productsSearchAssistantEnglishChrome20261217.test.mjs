import { assertMirror } from './helpers/nativeDictionaryMirror.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
import { EN_PRODUCTS_SEARCH_ASSISTANT_CHROME, productsSearchAssistantText } from '../src/utils/productsSearchAssistantI18n.js'

// Products, search & assistant chrome coverage (Ahmed, 17 Dec 2026): every Arabic UI string on
// the products/boycott screens, global search, and Ask Rafeeq — web and native — must have an
// English entry. Product/brand/station proper names come from data and stay Arabic beside the
// English chrome. Search keywords, stopwords, matching regexes and Arabic normalization tables
// are allowlisted explicitly below: they are matching machinery, never displayed, and translating
// them would break Arabic search and assistant intent matching.
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/ProductsDirectory.jsx', 'src/components/ProductSheet.jsx',
  'src/components/GlobalSearch.jsx', 'src/components/AiAssistant.jsx',
  'src/components/PublicProductHistory.jsx', 'src/utils/assistantText.js',
  'src/utils/assistantGuidance.js', 'src/utils/globalSearch.js', 'src/utils/barcodeMiss.js',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_MISSING = !fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
// The native half lives in a sibling checkout that is not always present next to this repo. When it is absent the
// test says so and skips, instead of passing on the web half alone or crashing the whole file.
const SKIP_NATIVE = 'the native-widgets checkout is not next to this repo, so the native half is not checked'
const NATIVE_FILES = [
  'products/ui/ProductsScreen.kt', 'products/ui/ProductSheet.kt', 'products/ui/BarcodeScan.kt',
  'products/ui/ProductImage.kt', 'products/ui/BundledMarks.kt', 'search/ui/SearchSheet.kt',
  'assistant/ui/AskRafeeqSheet.kt', 'assistant/AssistantGuidance.kt', 'assistant/AssistantChat.kt',
  'products/ProductReport.kt', 'products/ProductSuggest.kt', 'search/SearchItems.kt',
]
// Matching machinery only: keywords, stopwords, regexes, normalization, one nested-template fragment.
const ALLOW = new Set([
  // Regexes the assistant matches against, never displayed: the dose-safety branch added 17 Dec.
  'جرعه|جرعات|وصفه طبي|dose|dosage|prescription|diagnos',
  ' و ', '،\u00A0', 'ا', 'ه', 'ي', 'و', '، ', 'من', '؟',
  "انت ",
  "مقاطعة مقاطعه منتجات",
  "اذكار أذكار حصن المسلم",
  "قران تلاوة استماع",
  "الفجر والظهر والعصر والمغرب والعشاء",
  "مواقيت الصلاة وقت الاذان اذان الفجر الظهر العصر المغرب العشاء صلاة اليوم",
  "راديو القرآن",
  "استماع وتلاوة",
  "راديو اذاعة استماع تلاوة قران مشايخ بث",
  "بوصلة القبلة والكعبة",
  "قبلة القبلة اتجاه القبلة بوصلة الكعبة مكة اتجاه الصلاة سمت القبلة",
  "محطة مترو",
  "محطة قطار سكة حديد",
  "قطار ${x.no} · ${x.line}",
  "BRT · محطة ",
  "محطة ترددي بي ار تي brt",
  "اتوبيس أتوبيس نقل عام",
  "اوتوبيس أوتوبيس سفر",
  "موقف ميكروباص",
  "تأشيرة ",
  "تأشيرة فيزا visa",
  "اسأل رفيق مساعد ذكاء اصطناعي ask ai",
  "ضاعت",
  "ضايع",
  "ضايعة",
  "فين",
  "فينه",
  "ازاي",
  "إزاي",
  "عايز",
  "عاوز",
  "عايزة",
  "محتاج",
  "محتاجة",
  "على",
  "في",
  "عن",
  "هو",
  "هي",
  "ايه",
  "إيه",
  "ليه",
  "امتى",
  "بتاع",
  "بتاعة",
  "يا",
  "مكاتب",
  "فرع",
  "فروع",
  "مجمع",
  "منطقة",
  "حي",
  "شارع",
  "قريب",
  "اقرب",
  "أقرب",
  "ال",
  "${countResults(results, lang)}${lang === 'en' ? ' in ' : ' في '}${countGroups(groups, lang)}",
  "[أإآ]",
  "ة",
  "ى",
  "[رقم محجوب]",
  "[بريد محجوب]",
  "طوارئ|اسعاف|نجده|مطافي|حريق|emergency|ambulance",
  "تموين|ration",
  "ضريب|tax card",
  "فاقد|تالف|ضاعت|ضاع|فقدت|مفقود|اتسرق|مسروق|lost|damaged",
  "بطاقتي|بطاقه|رقم قومي|سجل مدني|national id",
  "باسبور|جواز سفر|جوازات|passport",
  "فيش|صحيفه الحاله|تشبيه|criminal record",
  "توكيل|شهر عقاري|notary",
  "رمسيس|محطه مصر|الشهداء|ramses",
  "سوبر جيت|جو باص|بلو باص|سفر|train|bus|metro|transit|مواصلات|قطار|مترو",
  "مدرسه|مدارس|مصروفات|school",
  "وقت الاذان اذان صلاة اليوم",
  "قبلة بوصلة الكعبة مكة",
  "اذكار أذكار الصباح المساء",
  "راديو اذاعة استماع تلاوة قران",
  "طوارئ نجدة اسعاف مطافي حريق شرطة",
  "اتوبيس نقل عام خطوط",
  "ميكروباص موقف مواقف",
  "قطار العاصمة lrt كهربائي خفيف",
  "ترددي brt دائري",
  "ميكروباص موقف ",
  "ترددي brt $name محطة",
  "مقاطعة منتجات",
  "${prefix} (${count}${en?(count===1?' product':' products'):(count>=3&&count<=10?' منتجات':' منتج')})",
  // Native search keyword lists: the strings a query is matched against, never rendered. Translating them would break
  // Arabic search in the app.
  'metro station محطة مترو ${SearchAliases.latinName(name)}',
  'train station محطة قطار ${enrLatinFor(name)}',
  'train station محطة قطار ${station.en.lowercase()}',
  'surah chapter quran سورة ${surah.number}',
  'reciter reader quran recitation tilawa قارئ تلاوة ',
  'وقت الاذان اذان صلاة اليوم prayer times adhan salah',
  'قبلة بوصلة الكعبة مكة qibla compass kaaba mecca',
  'اذكار أذكار الصباح المساء adhkar morning evening',
  'راديو اذاعة استماع تلاوة قران radio quran recitation listen',
  'اتوبيس نقل عام خطوط bus public transport routes',
  'ميكروباص موقف مواقف microbus stand terminal',
  'قطار العاصمة lrt كهربائي خفيف light rail capital train',
  'ترددي brt دائري bus rapid transit ring road',
  'microbus stand terminal ميكروباص موقف ${SearchAliases.latinName(hub)} ',
  '$label $name محطة station ${SearchAliases.latinName(name)}',
  'ترددي brt $name محطة station ${SearchAliases.latinName(name)}',
])

// A regex is not interface copy: a literal carrying (? is a pattern the code matches with, never a sentence a screen
// prints. The one that reached this list is `(?<!م)فيش|صحيفه الحاله|تشبيه|criminal record` in
// assistant/AssistantGuidance.kt. Narrow on purpose: a plain | or a word stays counted, because those can be real copy.
const isRegexLiteral = s => s.includes('(?')
function literals(text) {
  const clean = text.split('\n').filter(l => !l.trimStart().startsWith('//')).join('\n')
  const out = []
  for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) {
    const s = m[1] ?? m[2] ?? m[3]
    if (ARABIC.test(s) && !isRegexLiteral(s)) out.push(unesc(s))
  }
  for (const line of clean.split('\n')) for (const m of line.matchAll(/>([^<>{}]+)</g)) {
    const s = m[1].trim()
    if (ARABIC.test(s) && s.length > 1) out.push(unesc(s))
  }
  return out
}
const isFragment = s =>
  s.startsWith(')}') || s.startsWith('])') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') || s.includes('\\n') ||
  s.includes('\n') || /(?:^|\s)(?:const|let|return|function)\s/.test(s) || s.includes('.includes(') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

// The web half runs everywhere, including CI where the native checkout is absent. The native half runs only when that
// checkout is next to this repo: skipping the whole test when it is missing meant CI never checked the web strings at
// all, which is the green-badge-that-means-nothing this file exists to avoid.
function chromeStringsMissing(files, base) {
  const dictNorm = new Set(Object.keys(EN_PRODUCTS_SEARCH_ASSISTANT_CHROME).map(norm))
  const missing = []
  let checked = 0
  for (const f of files) {
    const text = fs.readFileSync(new URL(`${base}/${f}`, import.meta.url), 'utf8')
    for (const s of new Set(literals(text))) {
      if (isFragment(s) || ALLOW.has(s)) continue
      checked += 1
      if (!dictNorm.has(norm(s))) missing.push(`${f}: ${s}`)
    }
  }
  return { missing, checked }
}

test('every web products/search/assistant chrome string has an English entry', () => {
  const { missing, checked } = chromeStringsMissing(WEB_FILES, '..')
  assert.ok(checked >= 40, `only ${checked} web chrome strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('every native products/search/assistant chrome string has an English entry', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const { missing, checked } = chromeStringsMissing(NATIVE_FILES, NATIVE_ROOT)
  assert.ok(checked >= 100, `only ${checked} native chrome strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_PRODUCTS_SEARCH_ASSISTANT_CHROME)
  assert.ok(entries.length >= 289, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder ${m[1]}: ${ar}`)
  }
  // 'Boycotted', not 'Boycott': the count form «مقاطعة {count}» reads "Boycotted 211", and "Boycott 211" is
  // not English. The widget's dictionary carried the adjectival form and this side follows it.
  assert.equal(productsSearchAssistantText('en', 'مقاطعة'), 'Boycotted')
  assert.equal(productsSearchAssistantText('ar', 'مقاطعة'), 'مقاطعة')
  assert.equal(productsSearchAssistantText('en', 'باركود: {code}', { code: '6223' }), 'Barcode: 6223')
})

// Three entries the web keeps and the widget must not carry: Ahmed's ruling of 20 December («غير مؤكد دي ملهاش
// لازمة») removed the hedge sentence that sat under the green verdict badge, and ProductSheetLogicTest fails if any
// of the three reappears in the widget dictionary. The web still uses them outside that badge, so the mirror is the
// widget's set, not the web's: native must hold exactly the web dictionary minus these.
const WEB_ONLY_BY_RULING = new Set([
  'تصنيف غير مؤكد',
  'عدم ظهور منتج كمقاطعة مش معناه إنه مش مقاطعة. ',
  'مش في قائمة المقاطعة — غير مؤكد {count}',
  'الدليل بيعرض المنتجات اللي ليها مصادر، وتاريخ مراجعتها، والبدائل المتاحة في كل سجل. عدم ظهور منتج كمقاطعة مش معناه إنه مش مقاطعة. ',
])
test('native mirror carries the same entries as the web dictionary', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const kt = fs.readFileSync(new URL(`${NATIVE_ROOT}/i18n/ProductsSearchAssistantChrome.kt`, import.meta.url), 'utf8')
  const pairs = [...kt.matchAll(/^\s+"((?:[^"\\]|\\.)*)" to "((?:[^"\\]|\\.)*)",$/gm)]
    .map(m => [unesc(m[1]), unesc(m[2])])
  for (const ar of WEB_ONLY_BY_RULING) assert.ok(!pairs.some(([k]) => k === ar), 'the widget must not carry the hedge entry: ' + ar)
  // A count is not a guard: the two dictionaries are compared entry by entry, in both directions, and a missing
  // key is named (23 Dec 2026).
  // The boycott guide's own rows: the app shows the verdict, not the guide's explanatory lines (23 Dec 2026).
  const WEB_ONLY_GUIDE = new Set([
    // Web keeps local history until the final server page. Native clears the device first.
    'المسح لسه مخلصش. اضغط «مسح الكل» تاني عشان تكمّل.',
    'ماقدرتش أتأكد إن المحادثات اتمسحت. جرّب تاني.',
    'بنمسح…',
    'مستنيين الرد…',
    'تصنيف غير مؤكد',
    'عدم ظهور منتج كمقاطعة مش معناه إنه مش مقاطعة. ',
    'مش في قائمة المقاطعة — غير مؤكد {count}',
    'الدليل بيعرض المنتجات اللي ليها مصادر، وتاريخ مراجعتها، والبدائل المتاحة في كل سجل. عدم ظهور منتج كمقاطعة مش معناه إنه مش مقاطعة. ',
  ])
  assertMirror(assert, pairs, EN_PRODUCTS_SEARCH_ASSISTANT_CHROME, { nativeOnlyAllowed: WEB_ONLY_BY_RULING, webOnlyAllowed: WEB_ONLY_GUIDE })
})

test('wiring is in place and search chips keep Arabic queries', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const nat = NATIVE_FILES.map(f => fs.readFileSync(new URL(`${NATIVE_ROOT}/${f}`, import.meta.url), 'utf8')).join('\n')
  assert.ok((nat.match(/ProductsSearchAssistantChrome\.tr\(/g) || []).length >= 90, 'native wiring missing')
  assert.ok(nat.includes('listOf("بطاقة", "ميكروباص", "طوارئ", "سورة الكهف")'), 'search chip queries must stay Arabic')
  const web = WEB_FILES.map(f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8')).join('\n')
  assert.ok((web.match(/psa\(lang,/g) || []).length >= 4, 'web wiring missing')
})
