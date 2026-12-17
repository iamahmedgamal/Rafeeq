// Report only, never blocking (Ahmed via main, 18 Dec 2026). The other report counts Arabic the dictionary does not
// carry; this one counts the opposite gap: a string the dictionary DOES carry, rendered without going through tr(), so
// an English build shows it in Arabic anyway. Muse's audit found exactly this shape in ProManual and WeatherFxStrip,
// and a dictionary-key count cannot see it.
//
// Candidates, not verdicts: a key handed to another function that wraps it at the render site looks the same from here
// as one rendered raw, so the list is for a person to read, not a gate.
import fs from 'node:fs'
import path from 'node:path'

const NATIVE = process.env.NATIVE_DIR || '../native-widgets'
const ROOT = path.join(NATIVE, 'app/src/main/java/eg/rafeeq/app')
const arabic = /[\u0600-\u06FF]/
// Only the files that draw: a data file holds station names, categories and matchers that are also dictionary keys,
// and whether one of those reaches a screen already wrapped is a question for the render site, not the table.
const SKIP = /\/i18n\/|HamzaFix|Tables|DictData|\/data\/|Data\.kt$|Repository|Room|Dao|Model|Entity|Parser|Normalizer|\/test\//
const SUFFIX = /(Screen|Block|Sheet|Card|Dialog|Copy|Logic|Chrome|Text|Labels|States|Flows|Tab)\.kt$/
const isUi = f => (/\/ui\//.test(f) || SUFFIX.test(f)) && !SKIP.test(f)

// Same literal reader as the gate and the outside-scope report: a Kotlin string can hold "${...}" with a quote inside.
function kotlinStrings(src) {
  const out = []
  let i = 0
  while (i < src.length) {
    if (src.startsWith('//', i)) { const n = src.indexOf('\n', i); i = n < 0 ? src.length : n; continue }
    if (src.startsWith('/*', i)) { const n = src.indexOf('*/', i + 2); i = n < 0 ? src.length : n + 2; continue }
    if (src[i] !== '"') { i += 1; continue }
    if (src.startsWith('"""', i)) { const n = src.indexOf('"""', i + 3); out.push({ text: src.slice(i + 3, n < 0 ? src.length : n), at: i }); i = n < 0 ? src.length : n + 3; continue }
    let j = i + 1, buf = '', depth = 0
    while (j < src.length) {
      const c = src[j]
      if (c === '\\') { buf += src[j + 1] ?? ''; j += 2; continue }
      if (c === '$' && src[j + 1] === '{') { depth += 1; buf += '${'; j += 2; continue }
      if (c === '}' && depth > 0) { depth -= 1; buf += '}'; j += 1; continue }
      if (c === '"' && depth === 0) break
      buf += c; j += 1
    }
    out.push({ text: buf, at: i }); i = j + 1
  }
  return out
}

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
  const full = path.join(dir, e.name)
  return e.isDirectory() ? walk(full) : (e.name.endsWith('.kt') ? [full] : [])
})

// Every key any *Chrome object carries.
const dict = new Set()
for (const name of fs.readdirSync(path.join(ROOT, 'i18n')).filter(n => n.endsWith('.kt')))
  for (const { text } of kotlinStrings(fs.readFileSync(path.join(ROOT, 'i18n', name), 'utf8'))) dict.add(text)

const WRAPPED = /\b(?:tr|Tr)\(\s*$/
const rows = []
for (const file of walk(ROOT)) {
  if (!isUi(file)) continue
  const src = fs.readFileSync(file, 'utf8')
  for (const { text, at } of kotlinStrings(src)) {
    if (!arabic.test(text) || !dict.has(text)) continue
    const before = src.slice(Math.max(0, at - 80), at)
    if (WRAPPED.test(before)) continue
    // The call the literal sits in. A declaration (const val, a listOf table, a named argument) can be wrapped where it
    // is drawn, and this check cannot see that far; an inline literal inside a drawing call cannot be.
    let k = at - 1
    while (k >= 0 && /[\s,]/.test(src[k])) k -= 1
    let name = ''
    if (src[k] === '(') {
      let m = k - 1
      while (m >= 0 && /[\w.]/.test(src[m])) m -= 1
      name = src.slice(m + 1, k)
    }
    const DRAWING = /(Text|Muted|Body|Bold|Title|Label|appendLine|append|setMessage|Message|Notification|Hint|Subtitle|Caption|Amber|Inner|Button|Badge|Placeholder|placeholder|description|title)$/
    // Helpers that translate inside themselves. A list of names is a list of holes, so every entry says why it is here.
    const WRAPS_INSIDE = /^(ArabicSourceLabel)$/
    if (WRAPS_INSIDE.test(name)) continue
    if (!DRAWING.test(name)) continue
    const lineStart = src.lastIndexOf('\n', at) + 1
    const lineEnd = src.indexOf('\n', at)
    const line = src.slice(lineStart, lineEnd < 0 ? src.length : lineEnd).trim()
    // A map entry's left side is a lookup key, not something drawn.
    if (/^"[^"]*"\s*to\s/.test(line)) continue
    rows.push({ file: path.relative(ROOT, file), line: src.slice(0, at).split('\n').length, text, code: line.slice(0, 110) })
  }
}

if (process.env.JSON) { console.log(JSON.stringify(rows, null, 1)); process.exit(0) }
const byFile = new Map()
for (const r of rows) byFile.set(r.file, (byFile.get(r.file) || 0) + 1)
console.log(`dictionary keys rendered without tr(): ${rows.length} in ${byFile.size} files`)
for (const [f, n] of [...byFile.entries()].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(4), f)
if (process.env.SHOW) for (const r of rows.filter(r => r.file.includes(process.env.SHOW))) console.log(`  ${r.file}:${r.line}  ${r.text.slice(0, 60)}  |  ${r.code}`)
