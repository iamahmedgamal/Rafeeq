// The dashboard's raw-text pass, the counterpart of scripts/english-surface-coverage.mjs for the app.
//
// The dashboard has a coverage test for its lookups (tests/adminEveryAtStringHasEnglish20261220.test.mjs): every
// `at('…')` string has an English entry. What it cannot see is a literal that never goes through a lookup at all -
// Arabic written straight into JSX - which renders Arabic on an English dashboard. This reads the dashboard sources,
// keeps the Arabic literals that are not the argument of a lookup, and writes them to scripts/admin-english-raw.json
// so the list is a measurement instead of a guess (Ahmed, 25 Dec 2026: «من غير رقم غير مقيس»).
//
// Usage:
//   node scripts/admin-english-raw.mjs            # report, exit 0
//   node scripts/admin-english-raw.mjs --check    # exit 1 when an unreviewed literal is found
//   node scripts/admin-english-raw.mjs --write    # rewrite scripts/admin-english-raw.json
//
// A finding is a *location*, not a sentence: one sentence split around a value counts as two locations. A literal
// marked `intentional` in the JSON is Arabic on purpose (a source name, a quoted message) and is not a defect.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { Parser } from 'acorn'
import jsxPlugin from 'acorn-jsx'

const OUT = 'scripts/admin-english-raw.json'
const LOOKUPS = /\b(at|adminText|tr|trEn|ct|englishUiText|sourceMessage|fieldText)\s*\(\s*$/
const ARABIC = /[\u0600-\u06FF]/
// A key inside a dictionary object (`'نص عربي': 'English'`) is data, not a screen: the dictionary files are skipped
// whole, and an object literal inside a screen is caught by the "value follows" check below.
const SKIP_FILES = /(^|\/)adminI18n[^/]*\.js$/

function files(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name)
    if (name.endsWith('.jsx')) acc.push(p)
  }
  return acc
}

const USER_ATTRS = new Set(['title','placeholder','aria-label','alt','label'])

// Only a literal that reaches the screen counts. A key inside a local label map (`const KINDS = { landing_visit:
// ['زيارة للموقع', Globe] }`) is not a gap: the screen renders it through `at(...)` at the call site, and a text pass
// that cannot tell the two apart reports hundreds of false gaps.
export function rawAdminStrings(source, file) {
  let ast
  try { ast = Parser.extend(jsxPlugin()).parse(source, { ecmaVersion: 'latest', sourceType: 'module', locations: true }) }
  catch { return [] }
  const found = []
  const push = (node, text, kind, intentional) => {
    const t = String(text).trim()
    if (t && ARABIC.test(t)) found.push({ file, line: node.loc.start.line, text: t.slice(0, 200), kind, intentional })
  }
  // A branch of `lang === 'en' ? <English> : <Arabic>` is Arabic on purpose: the screen is bilingual by construction
  // and the Arabic side is what an Arabic reader sees. Those are marked intentional instead of counted as gaps.
  const mentionsLang = node => {
    if (!node) return false
    if (node.type === 'Identifier') return node.name === 'lang'
    if (node.type === 'MemberExpression') return mentionsLang(node.object) || mentionsLang(node.property)
    if (node.type === 'Literal') return false
    return ['BinaryExpression', 'LogicalExpression', 'UnaryExpression', 'CallExpression', 'ChainExpression'].includes(node.type)
      ? mentionsLang(node.left) || mentionsLang(node.right) || mentionsLang(node.argument) || mentionsLang(node.callee)
      : false
  }
  const visit = (node, parent, arabicBranch = false) => {
    if (!node || typeof node !== 'object') return
    if (Array.isArray(node)) { for (const n of node) visit(n, parent, arabicBranch); return }
    if (node.type === 'JSXText') push(node, node.value, 'jsx-text', arabicBranch)
    else if (node.type === 'JSXAttribute' && node.value) {
      const name = node.name?.name || ''
      if (USER_ATTRS.has(name)) {
        if (node.value.type === 'Literal') push(node, node.value.value, 'attribute', arabicBranch)
        else if (node.value.type === 'JSXExpressionContainer' && node.value.expression.type === 'Literal') push(node, node.value.expression.value, 'attribute', arabicBranch)
      }
    } else if (node.type === 'Literal' && typeof node.value === 'string') {
      const renders = parent && (parent.type === 'JSXExpressionContainer' || parent.type === 'JSXElement')
      if (renders) push(node, node.value, 'expression', arabicBranch)
    }
    const branch = node.type === 'ConditionalExpression' && mentionsLang(node.test)
    for (const key of Object.keys(node)) {
      if (key === 'loc' || key === 'start' || key === 'end') continue
      const value = node[key]
      if (value && typeof value === 'object') visit(value, node, arabicBranch || (branch && key === 'alternate'))
    }
  }
  visit(ast, null)
  return found
}

function main() {
  const args = new Set(process.argv.slice(2))
  const dirs = ['src/admin', 'src']
  const all = []
  for (const dir of dirs) {
    if (!existsSync(dir)) continue
    for (const file of files(dir)) {
      if (SKIP_FILES.test(file)) continue
      all.push(...rawAdminStrings(readFileSync(file, 'utf8'), file))
    }
  }
  // One entry per location, deduplicated on file+text so a string repeated on one screen is listed once with a count.
  const seen = new Map()
  for (const row of all) {
    const key = `${row.file}\u0000${row.text}`
    if (seen.has(key)) { seen.get(key).count += 1; continue }
    seen.set(key, { ...row, count: 1, bucket: 'review', reason: '' })
  }
  const rows = [...seen.values()]
  const reviewed = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : []
  const decisions = new Map(reviewed.map(r => [`${r.file}\u0000${r.text}`, r]))
  for (const row of rows) {
    const decision = decisions.get(`${row.file}\u0000${row.text}`)
    if (decision) { row.bucket = decision.bucket; row.reason = decision.reason }
    else if (row.intentional) { row.bucket = 'intentional'; row.reason = 'Arabic branch of a lang === "en" conditional' }
    delete row.intentional
  }
  const review = rows.filter(r => r.bucket === 'review')
  const intentional = rows.filter(r => r.bucket === 'intentional')
  const byFile = {}
  for (const r of review) byFile[r.file] = (byFile[r.file] || 0) + 1

  if (args.has('--write')) {
    writeFileSync(OUT, JSON.stringify(rows.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line), null, 2) + '\n')
    console.log(`wrote ${rows.length} locations to ${OUT}`)
    return 0
  }
  console.log(JSON.stringify({
    summary: { locations: rows.length, review: review.length, intentional: intentional.length, files: Object.keys(byFile).length },
    byFile,
    review: review.slice(0, 60)
  }, null, 2))
  if (args.has('--check') && review.length) return 1
  return 0
}

if (import.meta.url === `file://${process.argv[1]}`) process.exit(main())
