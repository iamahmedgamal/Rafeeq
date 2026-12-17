// Report only, never blocking (Ahmed, 17 Dec 2026). The gate covers ui/ plus a list of file suffixes, and any list of
// suffixes has holes: GoalsStore.kt held an Arabic sentence that never reached the dictionary and the gate could not
// see the file at all. This report scans every Kotlin file and says how much Arabic lives outside the gate's scope, so
// a new file shows up in the log instead of being found by accident a month later.
//
// The scope rule below must stay identical to tests/report-only/nativeEnglishBuildHasNoNewArabic20261217.test.mjs
// (SKIP and isUi). If they drift, this report stops describing the gate.
import fs from 'node:fs'
import path from 'node:path'

const NATIVE = process.env.NATIVE_DIR || '../native-widgets'
const ROOT = path.join(NATIVE, 'app/src/main/java/eg/rafeeq/app')
const SKIP = /\/i18n\/|HamzaFix|Tables|DictData|\/data\/|Data\.kt$|Repository|Room|Dao|Model|Entity|Parser|Normalizer|\/test\//
const SUFFIX = /(Screen|Block|Sheet|Card|Dialog|Copy|Logic|Chrome|Text|Labels|States|Flows|Tab)\.kt$/
const arabic = /[\u0600-\u06FF]/
const isUi = f => (/\/ui\//.test(f) || SUFFIX.test(f)) && !SKIP.test(f)

// Same literal reader as the gate: a Kotlin string can hold "${...}" with a quote inside the expression.
function kotlinStrings(src) {
  const out = []
  let i = 0
  while (i < src.length) {
    if (src.startsWith('//', i)) { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; continue }
    if (src.startsWith('/*', i)) { const n = src.indexOf('*/', i + 2); i = n < 0 ? src.length : n + 2; continue }
    if (src[i] !== '"') { i += 1; continue }
    if (src.startsWith('"""', i)) { const n = src.indexOf('"""', i + 3); out.push(src.slice(i + 3, n < 0 ? src.length : n)); i = n < 0 ? src.length : n + 3; continue }
    let j = i + 1, buf = '', depth = 0
    while (j < src.length) {
      const c = src[j]
      if (c === '\\') { buf += src[j + 1] ?? ''; j += 2; continue }
      if (c === '$' && src[j + 1] === '{') { depth += 1; buf += '${'; j += 2; continue }
      if (c === '}' && depth > 0) { depth -= 1; buf += '}'; j += 1; continue }
      if (c === '"' && depth === 0) break
      buf += c; j += 1
    }
    out.push(buf); i = j + 1
  }
  return out
}

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const full = path.join(dir, e.name)
  return e.isDirectory() ? walk(full) : (e.name.endsWith('.kt') ? [full] : [])
})

// A string the dictionary already carries is translated even when its file is outside the gate's scope, so it is not
// a leak: count only Arabic that has no dictionary entry.
const dict = new Set()
for (const name of fs.readdirSync(path.join(ROOT, 'i18n')).filter(n => n.endsWith('.kt'))) {
  for (const text of kotlinStrings(fs.readFileSync(path.join(ROOT, 'i18n', name), 'utf8'))) dict.add(text)
}

const perFile = new Map()
const seenByFile = new Map()
for (const file of walk(ROOT)) {
  // A file in scope is the gate's business, and a file SKIP excludes is a dictionary, a normaliser or a data table:
  // neither is a leak. What is left is a file nobody measures.
  if (isUi(file) || SKIP.test(file)) continue
  const src = fs.readFileSync(file, 'utf8')
  // The gate's second mechanism: if (english) "EN" else "AR" counts as translated when the English branch carries no
  // Arabic. This report has to apply it too, or it counts strings the gate already treats as done and the two numbers
  // stop describing the same thing (Ahmed, 17 Dec 2026: both mechanisms count).
  const inline = new Set()
  for (const m of src.matchAll(/if\s*\(\s*(?:[\w.]*\.)?(?:english|en|isEn|lang\s*==\s*"en")\s*\)\s*\{?\s*"((?:[^"\\]|\\.)*)"[\s\S]{0,600}?else\s*\{?\s*"((?:[^"\\]|\\.)*)"/g)) {
    if (!arabic.test(m[1]) && arabic.test(m[2])) inline.add(m[2])
  }
  const seen = new Set()
  for (const text of kotlinStrings(src)) {
    if (arabic.test(text) && text.trim().length > 1 && !dict.has(text) && !inline.has(text)) seen.add(text)
  }
  if (seen.size) { perFile.set(path.relative(NATIVE, file), seen.size); seenByFile.set(path.relative(NATIVE, file), seen) }
}
const total = [...perFile.values()].reduce((a, b) => a + b, 0)
if (process.env.JSONOUT) { console.log(JSON.stringify([...perFile.entries()].map(([f,n])=>[f,n,[...seenByFile.get(f)]]))); process.exit(0) }
console.log(`Arabic strings in files outside the gate's scope: ${total} in ${perFile.size} files`)
for (const [f, n] of [...perFile.entries()].sort((a, b) => b[1] - a[1])) console.log(`  ${String(n).padStart(4)} ${f}`)
