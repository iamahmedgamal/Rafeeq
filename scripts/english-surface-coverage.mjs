// Report known static lookup sites by surface. No parity requirement: the dictionary
// used at the call site decides what English actually displays. Dynamic keys and raw
// UI strings still need separate review; do not interpret this report as total UI coverage.
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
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
const nativeSrc = path.join(nativeRoot, 'app/src/main/java')
const arabic = /[\p{Script=Arabic}&&\p{Letter}]/v
const walk = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
  const file = path.join(dir, entry.name)
  if (entry.isDirectory()) return walk(file, ext)
  return entry.isFile() && ext.test(file) ? [file] : []
})
const decode = s => s.replace(/\\u([\da-f]{4})|\\([\s\S])/gi, (_, hex, c) => hex ? String.fromCharCode(parseInt(hex, 16)) : ({ n: '\n', t: '\t', r: '\r' }[c] ?? c))
// Retain offsets so every hit can be checked at its original line. Discard comments
// instead of interpreting an old call in a comment as an untranslated UI string.
const strip = src => src.replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, m => m.startsWith('//') || m.startsWith('/*') ? m.replace(/[^\n]/g, ' ') : m)
const lit = String.raw`(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|\x60((?:[^\x60\\\n]|\\.)*)\x60)`
const calls = new Map([
  ['trEn', [1, s => trEn(s, 'en')]], ['englishUiText', [1, s => englishUiText(s, 'en')]], ['et', [1, s => expensesText('en', s)]],
  ['wt', [1, s => worshipText('en', s)]], ['pt', [1, s => proTravelText('en', s)]],
  ...Object.entries({ expensesText, proTravelText, productsSearchAssistantText, transitServicesText, worshipText, homeProfileText }).map(([name, fn]) => [name, [2, s => fn('en', s)]]),
])
const results = { web: { hits: 0, keys: new Set(), missing: new Map() }, native: { hits: 0, keys: new Set(), missing: new Map() } }
function check(surface, file, src, at, reader, raw, lookup) {
  if (!raw || /(^|[^\\])\$\{/.test(raw)) return
  const key = decode(raw)
  if (!arabic.test(key)) return
  const id = `${reader}\0${key}`
  const out = lookup(key)
  const r = results[surface]
  r.hits++
  r.keys.add(id)
  if (typeof out === 'string' && out.trim() && !arabic.test(out)) return
  const row = r.missing.get(id) ?? { reader, key, locations: [] }
  row.locations.push(`${file}:${src.slice(0, at).split('\n').length}`)
  r.missing.set(id, row)
}
for (const file of walk('src', /\.(?:jsx?|tsx?)$/)) {
  if (file.startsWith('src/data/')) continue
  const src = strip(fs.readFileSync(file, 'utf8'))
  const local = new Map()
  for (const imp of src.matchAll(/\bimport\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"]/g)) {
    if (!/\/(?:i18nContent|expensesI18n|proTravelI18n|productsSearchAssistantI18n|transitServicesI18n|worshipI18n|homeProfileI18n|englishUiText)(?:\.js)?$/.test(imp[2])) continue
    for (const part of imp[1].split(',')) {
      const [name, alias] = part.trim().split(/\s+as\s+/)
      if (calls.has(name)) local.set(alias || name, calls.get(name))
    }
  }
  for (const [, alias, fn] of src.matchAll(/\bconst\s+(\w+)\s*=\s*\(\s*ar\s*,\s*values\s*\)\s*=>\s*(\w+)\(ar,\s*getSavedLang\(\),\s*values\)/g)) {
    if (fn === 'trEn' && local.has(fn)) local.set(alias, local.get(fn))
  }
  for (const [name, [arg, fn]] of local) {
    const re = new RegExp(String.raw`(?<![\w.])${name}\s*\(\s*` + (arg === 2 ? String.raw`(?:[\w.]+|['"](?:en|ar)['"]|getSavedLang\(\))\s*,\s*` : '') + lit + String.raw`\s*(?=[,)])`, 'g')
    for (const m of src.matchAll(re)) check('web', file, src, m.index, name, m[1] ?? m[2] ?? m[3], fn)
  }
}
const chromeDir = path.join(nativeSrc, 'eg/rafeeq/app/i18n')
const dictionaries = new Map()
for (const file of walk(chromeDir, /(?:Chrome|DictData)\.kt$/)) {
  const src = fs.readFileSync(file, 'utf8')
  const en = src.indexOf('val en:')
  if (en < 0) continue
  const body = src.slice(en).split(/^\s{4}\)/m)[0]
  const pairs = [...body.matchAll(/"((?:[^"\\\n]|\\.)*)"\s+to\s+"((?:[^"\\\n]|\\.)*)"/g)].map(m => [decode(m[1]), decode(m[2])])
  if (!pairs.length) throw Error(`Could not read dictionary ${file}`)
  dictionaries.set(path.basename(file, '.kt'), new Map(pairs))
}
for (const file of walk(nativeSrc, /\.kt$/)) {
  if (file.startsWith(chromeDir + path.sep)) continue
  const src = strip(fs.readFileSync(file, 'utf8'))
  const re = new RegExp(String.raw`\b(\w+Chrome)\.tr\s*\(\s*${lit}\s*(?=[,)])`, 'g')
  for (const m of src.matchAll(re)) {
    const dict = dictionaries.get(m[1])
    if (dict) check('native', path.relative(nativeRoot, file), src, m.index, m[1], m[2], key => dict.get(key))
  }
}
const payload = Object.fromEntries(Object.entries(results).map(([surface, v]) => [surface, {
  lookupSites: v.hits, distinctLookupKeys: v.keys.size, missingCount: v.missing.size, missing: [...v.missing.values()],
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
payload.web.rawJsx = Object.fromEntries(Object.entries(rawWeb).map(([bucket, rows]) => [bucket, { count: rows.length, rows }]))
payload.scope = {
  lookups: 'Recognized calls with a static Arabic key. Does not prove coverage of indirect calls, aliases outside the recognized patterns, or locale-dependent data.',
  rawJsx: 'Literal text children and selected display/accessibility attributes; unresolved cases are review, not translated or confirmed missing.',
  rawNative: 'Not yet covered by this JSX pass. Native lookup results are not a total for the Android UI.',
}
console.log(JSON.stringify(payload, null, 2))
if (args.includes('--check')) {
  if (payload.native.missingCount || payload.web.missingCount || rawWeb.confirmed.length) process.exitCode = 1
  else if (rawWeb.review.length) process.exitCode = 2
}

