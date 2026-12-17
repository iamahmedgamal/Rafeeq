// 17 Dec (Muse's ruling, through Ahmed): «— المصدر بالعربية» is translated, as "The source is in Arabic". The nine
// strings she named are examples; the real request is that the whole class closes. A hand-written list of names is
// what missed those nine in the first place, so this test does not carry names: it reads the widget source, builds
// the English dictionary from the widget's own i18n files, and fails on any Arabic UI string that has no entry.
//
// It fails when the untranslated set GROWS. The strings that are already untranslated are recorded in
// docs/data/native-arabic-ui-baseline.json with the file each one lives in, so the debt is visible and countable
// and nobody can add to it silently. A shrinking list is progress and passes. Set NATIVE_I18N_STRICT=1 to fail on
// every untranslated string, for the day the widget side finishes.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const NATIVE = '../native-widgets'
const ROOT = path.join(NATIVE, 'app/src/main/java/eg/rafeeq/app')
const arabic = /[\u0600-\u06FF]/

// Chrome, not data: screens and the ui/ packages. The hamza normalisation list, tables and repositories are not
// strings a person reads in the English build.
const SKIP = /HamzaFix|Tables|DictData|\/data\/|Data\.kt$|Repository|Room|Dao|Model|Entity|Parser|Normalizer/
const isUi = f => (/\/ui\//.test(f) || /(Screen|Block|Sheet|Card|Dialog)\.kt$/.test(f)) && !SKIP.test(f)

// A Kotlin string literal can contain "${...}" interpolation, and a quote inside that expression is not the end of
// the string. A plain regex read those as separate strings (three of the first 236 were exactly that) and also
// missed dictionary entries, so this walks the source instead: comments skipped, interpolation tracked by depth.
function kotlinStrings(src) {
  const out = []
  let i = 0
  while (i < src.length) {
    if (src.startsWith('//', i)) { const j = src.indexOf('\n', i); i = j < 0 ? src.length : j + 1; continue }
    if (src.startsWith('/*', i)) { const j = src.indexOf('*/', i); i = j < 0 ? src.length : j + 2; continue }
    if (src[i] !== '"') { i += 1; continue }
    i += 1
    let buf = '', depth = 0
    while (i < src.length) {
      const ch = src[i]
      if (ch === '\\' && i + 1 < src.length) { buf += src.slice(i, i + 2); i += 2; continue }
      if (ch === '$' && src[i + 1] === '{') { depth += 1; buf += '${'; i += 2; continue }
      if (ch === '}' && depth > 0) { depth -= 1; buf += '}'; i += 1; continue }
      if (ch === '"' && depth === 0) { i += 1; break }
      buf += ch; i += 1
    }
    out.push(buf)
  }
  return out
}

function nativeUiStrings() {
  assert.ok(fs.existsSync(ROOT), 'the widget source is not beside this repo; the English build cannot be measured')
  const dict = new Set()
  const i18n = path.join(ROOT, 'i18n')
  for (const name of fs.readdirSync(i18n).filter(n => n.endsWith('.kt'))) {
    for (const text of kotlinStrings(fs.readFileSync(path.join(i18n, name), 'utf8'))) dict.add(text)
  }
  assert.ok(dict.size > 3000, 'the English dictionary did not parse: ' + dict.size + ' keys')
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full) : (e.name.endsWith('.kt') ? [full] : [])
  })
  const untranslated = new Map()
  let scanned = 0
  for (const file of walk(ROOT)) {
    if (!isUi(file)) continue
    scanned += 1
    for (const text of kotlinStrings(fs.readFileSync(file, 'utf8'))) {
      if (!arabic.test(text) || dict.has(text)) continue
      if (!untranslated.has(text)) untranslated.set(text, path.relative(NATIVE, file))
    }
  }
  assert.ok(scanned > 50, 'too few UI files were scanned: ' + scanned)
  return untranslated
}

test('the English widget build carries no Arabic UI string', () => {
  // Muse's target is zero. The baseline file records the debt as it stands, with the file each string lives in,
  // so the number is countable and nothing can be added quietly — but the test itself fails on every one of them.
  const baseline = JSON.parse(fs.readFileSync('docs/data/native-arabic-ui-baseline.json', 'utf8'))
  const now = nativeUiStrings()
  const detail = [...now.entries()].slice(0, 10).map(([text, file]) => `  ${file}: ${text.slice(0, 60)}`).join('\n')
  assert.equal(now.size, 0,
    `${now.size} Arabic UI strings have no English entry (recorded ${baseline._count} on ${baseline._measured}). ` +
    `First ten:\n${detail}`)
})
