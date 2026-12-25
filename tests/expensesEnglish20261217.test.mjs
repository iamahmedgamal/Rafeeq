import { assertMirror } from './helpers/nativeDictionaryMirror.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
// A Kotlin string literal escapes \n and \uXXXX; a JS string already holds the real character.
// Decoding them the same way is what makes the mirror comparison a comparison of text, not of escapes.
const unesc = s => s.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, e) => e.length === 5 && e[0] === 'u' ? String.fromCharCode(parseInt(e.slice(1), 16)) : e === 'n' ? '\n' : e === 't' ? '\t' : e)
import { EN_EXPENSES, expensesText } from '../src/utils/expensesI18n.js'
import { UI_TEXT } from '../src/utils/uiText.js'

// Expenses English coverage (Ahmed, 17 Dec 2026): every Arabic UI string in expenses,
// the monthly/household budget, goals, the printable report, the share card and the
// widget strings — web and native — must have an English entry, and ج.م shows as EGP.
// Out of scope by decision, and the only exclusions below: SmartExpense.kt Arabic
// input-matching keywords (not scanned), storage keys/comparisons/stored values
// (stored category names stay Arabic keys; only display translates), regexes, the
// Arabic-Indic digit table and separators amount parsing accepts, and flag names.
const ARABIC = /[\u0600-\u06FF]/
const WEB_FILES = [
  'src/components/Expenses.jsx', 'src/components/BudgetPanel.jsx', 'src/components/Goals.jsx',
  'src/utils/expensesReport.js', 'src/utils/expensesShare.js', 'src/utils/expensesStore.js',
  'src/utils/budgetTotals.js',
]
const NATIVE_ROOT = '../../native-widgets/app/src/main/java/eg/rafeeq/app'
const NATIVE_MISSING = !fs.existsSync(new URL(NATIVE_ROOT, import.meta.url))
// The native half lives in a sibling checkout that is not always present next to this repo. When it is absent the
// test says so and skips, instead of passing on the web half alone or crashing the whole file.
const SKIP_NATIVE = 'the native-widgets checkout is not next to this repo, so the native half is not checked'
const NATIVE_FILES = [
  ...(fs.existsSync(new URL(`${NATIVE_ROOT}/expenses/ui/`, import.meta.url)) ? fs.readdirSync(new URL(`${NATIVE_ROOT}/expenses/ui/`, import.meta.url)) : [])
    .filter(f => f.endsWith('.kt')).map(f => `expenses/ui/${f}`),
  'expenses/BudgetTotals.kt', 'expenses/ExpensesLog.kt', 'expenses/ExpensesStore.kt',
]
// Not chrome: the Arabic-Indic digits and separators parseAmount accepts as typed
// input (budgetTotals.js / BudgetTotals.kt), never displayed text.
const EXCLUDED = new Set(['٠١٢٣٤٥٦٧٨٩', '٫', '[٬,\\\\s]'])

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
    if (ARABIC.test(s) && s.length > 1 && !/["'`()]/.test(s)) out.push(s)
  }
  return out
}
// A fragment of a nested template, or a container literal whose Arabic sits inside
// et('…')/ExpensesChrome.tr("…") lookups (the report HTML shell), is not a string the
// user sees alone; its inner strings are extracted and checked separately.
const isFragment = s =>
  s.startsWith(')}') || s.startsWith('}') || s.startsWith('"') || s.trimStart().startsWith(':') || s.includes('\\n') ||
  s.includes("et('") || s.includes('ExpensesChrome.tr("') ||
  (s.includes('${') && (s.split('${').length !== s.split('}').length))
const norm = s => s.replace(/\$\{[^}]*\}/g, '{}').replace(/\$[A-Za-z_]\w*/g, '{}')
  .replace(/\{[^}]+\}/g, '{}').trim()

test('every expenses chrome string in web + native has an English entry', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const dictNorm = new Set(Object.keys(EN_EXPENSES).map(norm))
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
  assert.ok(checked >= 200, `only ${checked} chrome strings scanned — extractor broke`)
  assert.deepEqual(missing, [])
})

test('displayed strings whose source lives outside the scanned files are covered', () => {
  // Smart-entry category labels (billCalc.js EXPENSE_CATEGORIES / SmartExpense.kt
  // CATEGORIES — keywords stay Arabic, labels display through the dictionary) and
  // the goals strings Goals.jsx reads from uiText.js.
  for (const label of [
    'أكل وطلبات وسوبرماركت', 'مواصلات وبنزين وسيارة', 'صحة وأدوية ودكتور',
    'فواتير وبيت وإنترنت', 'مدارس ودروس وأولاد', 'مصروفات متنوعة وتحويلات',
  ]) assert.ok(EN_EXPENSES[label], `missing smart category label: ${label}`)
  for (const [key, value] of Object.entries(UI_TEXT))
    if (key.startsWith('goals-')) assert.ok(EN_EXPENSES[value], `missing goals string ${key}: ${value}`)
})

test('dictionary is complete, clean English, placeholders preserved', () => {
  const entries = Object.entries(EN_EXPENSES)
  assert.ok(entries.length >= 230, `entries ${entries.length}`)
  for (const [ar, en] of entries) {
    assert.ok(!ARABIC.test(en), `Arabic leaked into English value for: ${ar}`)
    // English may drop a placeholder whose Arabic word it absorbs, but it may
    // never invent one the Arabic template does not supply.
    const arPh = new Set([...ar.matchAll(/\{(\w+)\}/g)].map(m => m[1]))
    for (const m of en.matchAll(/\{(\w+)\}/g))
      assert.ok(arPh.has(m[1]), `invented placeholder {${m[1]}}: ${ar}`)
  }
  assert.equal(expensesText('en', 'ج.م'), 'EGP')
  assert.equal(expensesText('ar', 'ج.م'), 'ج.م')
  assert.equal(expensesText('en', 'أكل وشرب'), 'Food & drink')
  assert.equal(expensesText('en', 'متبقي من الميزانية: {amount} ج.م', { amount: 250 }), 'Budget remaining: 250 EGP')
  assert.equal(expensesText('ar', 'متبقي من الميزانية: {amount} ج.م', { amount: 250 }), 'متبقي من الميزانية: 250 ج.م')
})

test('native mirror carries the same entries as the web dictionary', { skip: NATIVE_MISSING && SKIP_NATIVE }, () => {
  const kt = fs.readFileSync(new URL(`${NATIVE_ROOT}/i18n/ExpensesChrome.kt`, import.meta.url), 'utf8')
  const pairs = [...kt.matchAll(/^\s+"((?:[^"\\]|\\.)*)" to "((?:[^"\\]|\\.)*)",$/gm)]
    .map(m => [unesc(m[1]), unesc(m[2])])
    // A count is not a guard: the two dictionaries are compared entry by entry, in both directions, and a missing
  // key is named (23 Dec 2026).
  // 25 Dec 2026 (main's decision): the web carries the English of the app's RELEASE branch
  // (build-482/transit-icons), and native main is still on the old line. Named per key, and the mirror helper
  // fails once native main carries the same English, so this is deleted the day the branch merges.
  const RELEASE_BRANCH_DRIFT = new Set(['مواصلات'])
  assertMirror(assert, pairs, EN_EXPENSES, { valueDriftAllowed: RELEASE_BRANCH_DRIFT })
})
