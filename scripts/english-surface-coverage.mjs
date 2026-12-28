// Report known static lookup sites by surface. No parity requirement: the dictionary
// used at the call site decides what English actually displays. Dynamic keys and raw
// UI strings still need separate review; do not interpret this report as total UI coverage.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { communityText } from '../src/utils/communityI18n.js'
import { vaultText } from '../src/utils/vaultI18n.js'
import { homeProfileText } from '../src/utils/homeProfileI18n.js'
import { englishUiText } from '../src/utils/englishUiText.js'

// ESLint already depends on this parser; use the version from the locked ESLint install.
const { parse } = createRequire(import.meta.resolve('eslint'))('espree')
import { trEn } from '../src/utils/i18nContent.js'
import { expensesText } from '../src/utils/expensesI18n.js'
import { proTravelText } from '../src/utils/proTravelI18n.js'
import { productsSearchAssistantText } from '../src/utils/productsSearchAssistantI18n.js'
import { transitServicesText } from '../src/utils/transitServicesI18n.js'
import { worshipText } from '../src/utils/worshipI18n.js'

const args = process.argv.slice(2)
const nativeRoot = args.find(arg => !arg.startsWith('--')) || '../native-widgets'
const webOnly = args.includes('--web-only')
const arabic = /[\p{Script=Arabic}&&\p{Letter}]/v
const walk = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
  const file = path.join(dir, entry.name).split(path.sep).join('/')
  if (entry.isDirectory()) return walk(file, ext)
  return entry.isFile() && ext.test(file) ? [file] : []
})
const decode = s => s.replace(/\\u([\da-f]{4})|\\([\s\S])/gi, (_, hex, c) => hex ? String.fromCharCode(parseInt(hex, 16)) : ({ n: '\n', t: '\t', r: '\r' }[c] ?? c))
// Retain offsets so every hit can be checked at its original line. Discard comments
// instead of interpreting an old call in a comment as an untranslated UI string.
const strip = src => src.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => m.startsWith('//') || m.startsWith('/*') ? m.replace(/[^\n]/g, ' ') : m)
const lit = String.raw`(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|\x60((?:[^\x60\\\n]|\\.)*)\x60)`
// Each entry carries the dictionary's own name as well as the alias a screen may use,
// so the report can say which dictionary answered at each surface, not just a total.
const calls = new Map([
  ['trEn', [1, s => trEn(s, 'en'), 'trEn']], ['englishUiText', [1, s => englishUiText(s, 'en'), 'englishUiText']],
  ['et', [1, s => expensesText('en', s), 'expensesText']], ['wt', [1, s => worshipText('en', s), 'worshipText']],
  ['ct', [1, s => communityText('en', s), 'communityText']], ['pt', [1, s => proTravelText('en', s), 'proTravelText']], ['vt', [1, s => vaultText('en', s), 'vaultText']],
  ...Object.entries({ expensesText, proTravelText, productsSearchAssistantText, transitServicesText, worshipText, homeProfileText, communityText, vaultText }).map(([name, fn]) => [name, [2, s => fn('en', s), name]]),
])
const results = { web: { hits: 0, keys: new Set(), missing: new Map(), byCall: new Map() } }
function check(surface, file, src, at, reader, raw, lookup) {
  if (!raw || /(^|[^\\])\$\{/.test(raw)) return
  const key = decode(raw)
  if (!arabic.test(key)) return
  const id = `${reader}\0${key}`
  const out = lookup(key)
  const r = results[surface]
  const group = r.byCall.get(reader) ?? { hits: 0, keys: new Set(), missing: new Map() }
  r.byCall.set(reader, group)
  r.hits++
  group.hits++
  r.keys.add(id)
  group.keys.add(key)
  if (typeof out === 'string' && out.trim() && !arabic.test(out)) return
  const row = r.missing.get(id) ?? { reader, key, locations: [] }
  row.locations.push(`${file}:${src.slice(0, at).split('\n').length}`)
  r.missing.set(id, row)
  group.missing.set(id, row)
}
for (const file of walk('src', /\.(?:jsx?|tsx?)$/)) {
  if (file.startsWith('src/data/')) continue
  const src = strip(fs.readFileSync(file, 'utf8'))
  const local = new Map()
  for (const imp of src.matchAll(/\bimport\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/g)) {
    if (!/\/(?:i18nContent|expensesI18n|proTravelI18n|productsSearchAssistantI18n|transitServicesI18n|worshipI18n|homeProfileI18n|englishUiText|communityI18n|vaultI18n)(?:\.js)?$/.test(imp[2])) continue
    for (const part of imp[1].split(',')) {
      const [name, alias] = part.trim().split(/\s+as\s+/)
      if (calls.has(name)) local.set(alias || name, calls.get(name))
    }
  }
  for (const [, alias, fn] of src.matchAll(/\bconst\s+(\w+)\s*=\s*\(\s*ar\s*,\s*values\s*\)\s*=>\s*(\w+)\(ar,\s*getSavedLang\(\),\s*values\)/g)) {
    if (fn === 'trEn' && local.has(fn)) local.set(alias, local.get(fn))
  }
  for (const [name, [arg, fn, dictionary]] of local) {
    const re = new RegExp(String.raw`(?<![\w.])${name}\s*\(\s*` + (arg === 2 ? String.raw`(?:[\w.]+|['"](?:en|ar)['"]|getSavedLang\(\))\s*,\s*` : '') + lit + String.raw`\s*(?=[,)])`, 'g')
    for (const m of src.matchAll(re)) check('web', file, src, m.index, dictionary ?? name, m[1] ?? m[2] ?? m[3], fn)
  }
}
const payload = Object.fromEntries(Object.entries(results).map(([surface, v]) => [surface, {
  lookupSites: v.hits, distinctLookupKeys: v.keys.size, missingCount: v.missing.size, missing: [...v.missing.values()],
  byDictionary: Object.fromEntries([...v.byCall].map(([name, g]) => [name, {
    lookupSites: g.hits, distinctLookupKeys: g.keys.size, missingCount: g.missing.size, missing: [...g.missing.values()],
  }])),
}]))
// Raw JSX is separate from missing lookup keys: a literal can be deliberately
// Arabic (an Arabic-only route, a quote, a name), or a label handed to a translated
// component. Only mark confirmed cases after tracing the rendering path.
const reviewed = new Map(JSON.parse(fs.readFileSync(new URL('./english-raw-review.json', import.meta.url), 'utf8')).map(row => [`${row.file}\0${row.kind}\0${row.text}`, row]))
const rawWeb = { confirmed: [], intentional: [], review: [] }
function fixedArabic(node) {
  if (node.type !== 'JSXElement') return false
  return node.openingElement.attributes.some(a => a.name?.name === 'lang' && a.value?.type === 'Literal' && a.value.value === 'ar')
}
function arabicSide(test, side) {
  if (test.type !== 'BinaryExpression' || !['===', '!=='].includes(test.operator)) return false
  const l = test.left
  const locale = l.type === 'Identifier' && l.name === 'lang' || l.type === 'CallExpression' && l.callee.name === 'getSavedLang' && !l.arguments.length
  if (!locale || !['ar', 'en'].includes(test.right.value)) return false
  return (test.right.value === 'ar') === ((test.operator === '===') === (side === 'consequent'))
}
for (const file of walk('src', /\.jsx$/)) {
  const src = fs.readFileSync(file, 'utf8')
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', ecmaFeatures: { jsx: true }, loc: true })
  const collect = (node, kind, value, arOnly) => {
    const text = value?.replace(/\s+/g, ' ').trim()
    if (!text || !arabic.test(text)) return
    const decision = reviewed.get(`${file}\0${kind}\0${text}`)
    const bucket = arOnly ? 'intentional' : decision?.bucket || 'review'
    rawWeb[bucket].push({ file, line: node.loc.start.line, kind, text, ...(arOnly ? { reason: 'Explicit Arabic-only language branch or subtree' } : decision ? { reason: decision.reason } : {}) })
  }
  function visit(node, arOnly = false) {
    if (!node?.type) return
    arOnly ||= fixedArabic(node)
    if (node.type === 'JSXText') collect(node, 'text', node.value, arOnly)
    if (node.type === 'JSXExpressionContainer' && node.expression.type === 'Literal' && typeof node.expression.value === 'string') collect(node, 'expression', node.expression.value, arOnly)
    if (node.type === 'JSXAttribute' && /^(label|aria-label|placeholder|title|alt|description|hint|caption|aria-description)$/.test(node.name?.name) && node.value?.type === 'Literal') collect(node, node.name.name, node.value.value, arOnly)
    for (const [key, child] of Object.entries(node)) {
      if (key === 'loc') continue
      const childArabic = arOnly || (node.type === 'ConditionalExpression' && ['consequent', 'alternate'].includes(key) && arabicSide(node.test, key))
      if (Array.isArray(child)) child.forEach(item => visit(item, childArabic))
      else visit(child, childArabic)
    }
  }
  visit(ast)
}
if (!webOnly) {
  // The analyzer travels with this repository, not with the app: a gate that only exists in the repository it audits can
  // be changed by the change it is supposed to catch. The app's copy is the fallback for a tree that has not synced.
  const local = path.join(import.meta.dirname ?? path.dirname(new URL(import.meta.url).pathname), 'native-english-coverage.py')
  const analyzer = fs.existsSync(local) ? local : path.join(nativeRoot, 'scripts/native-english-coverage.py')
  payload.native = JSON.parse(execFileSync('python3', [analyzer, '--root', nativeRoot], {encoding:'utf8', maxBuffer:8*1024*1024}))
}
payload.web.rawJsx = Object.fromEntries(Object.entries(rawWeb).map(([bucket, rows]) => [bucket, { count: rows.length, rows }]))
payload.scope = {
  lookups: 'Recognized calls with a static Arabic key. Does not prove coverage of indirect calls, aliases outside the recognized patterns, or locale-dependent data.',
  rawJsx: 'Literal text children and selected display/accessibility attributes; unresolved cases are review, not translated or confirmed missing.',
  rawNative: 'The Android repository runs its own source extraction. Dynamic expressions remain separately reported.',
}
console.log(JSON.stringify(payload, null, 2))
if (args.includes('--check')) {
  const native = payload.native?.summary
  if (native?.missingLookups || native?.rawMissing || payload.web.missingCount || rawWeb.confirmed.length) process.exitCode = 1
  else if (native?.rawReview || rawWeb.review.length) process.exitCode = 2
}

