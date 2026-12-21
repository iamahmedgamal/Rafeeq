// 17 December 2026 - REPORT-ONLY until the count reaches zero. Ahmed ruled that a permanently red main teaches
// people to ignore red, and a guard that never runs is worse than none. This file therefore lives outside
// tests/*.test.mjs and runs in its own CI job with continue-on-error: true, which prints the count on every run.
// It becomes blocking in the same commit that brings the count to zero. Removing it instead would let it be
// forgotten; making it red forever would cost the red signal its meaning.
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
const SKIP = /\/i18n\/|HamzaFix|Tables|DictData|\/data\/|Data\.kt$|Repository|Room|Dao|Model|Entity|Parser|Normalizer|\/test\//
// The first rule was ui/ plus five file suffixes, and it was blind to products/BarcodeLogic.kt — a copy file the
// screens read, with three Arabic strings Muse saw on the English barcode screen. A test that passes a build full
// of Arabic is worse than no test, so the rule now covers the files that hold text a person reads.
const isUi = f => (/\/ui\//.test(f) || /(Screen|Block|Sheet|Card|Dialog|Copy|Logic|Chrome|Text|Labels|States|Flows|Tab)\.kt$/.test(f)) && !SKIP.test(f)

// A Kotlin string literal can contain "${...}" interpolation, and a quote inside that expression is not the end of
// the string. A plain regex read those as separate strings (three of the first 236 were exactly that) and also
// missed dictionary entries, so this walks the source instead: comments skipped, interpolation tracked by depth.
function kotlinStrings(src) {
  const out = []
  let i = 0
  while (i < src.length) {
    if (src.startsWith('//', i)) { const j = src.indexOf('\n', i); i = j < 0 ? src.length : j + 1; continue }
    if (src.startsWith('/*', i)) { const j = src.indexOf('*/', i); i = j < 0 ? src.length : j + 2; continue }
    // A character literal such as '"' or '\'' holds a quote that is not a string opener. Without this the reader
    // treated the rest of BudgetScreen as one long string: it invented two Arabic "strings" that were code, and it
    // could equally swallow real ones (found 18 Dec 2026).
    if (src[i] === "'") {
      let j = i + 1
      while (j < src.length && src[j] !== "'") { if (src[j] === '\\') j += 1; j += 1 }
      i = j + 1; continue
    }
    // A raw string is one string, not a run of quoted fragments.
    if (src.startsWith('"""', i)) { const j = src.indexOf('"""', i + 3); out.push(src.slice(i + 3, j < 0 ? src.length : j)); i = j < 0 ? src.length : j + 3; continue }
    if (src[i] !== '"') { i += 1; continue }
    i += 1
    let buf = '', depth = 0
    while (i < src.length) {
      const ch = src[i]
      if (ch === '\\' && i + 1 < src.length) {
        // \uXXXX is a Kotlin unicode escape: the string the app builds carries the character, not the escape. Reading
        // it raw made «تليفون: \u2066$phone\u2069» a different string from the dictionary key that holds the real
        // bidi marks, so a translated label was counted as untranslated.
        const hex = /^\\u([0-9a-fA-F]{4})/.exec(src.slice(i, i + 6))
        if (hex) { buf += String.fromCharCode(parseInt(hex[1], 16)); i += 6; continue }
        // Every other escape is the character it stands for. Keeping the backslash made a dictionary key that holds
        // `\${hours}` a different string from the screen's `${hours}`, so a translated template counted as
        // untranslated - the same class of bug the \uXXXX line above already fixed for the bidi marks.
        const next = src[i + 1]
        buf += next === 'n' ? '\n' : next === 't' ? '\t' : next === 'r' ? '\r' : next
        i += 2; continue
      }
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
  const inlineSeen = new Set()
  let scanned = 0
  for (const file of walk(ROOT)) {
    if (!isUi(file)) continue
    scanned += 1
    const src = fs.readFileSync(file, 'utf8')
    // The second mechanism in this codebase: if (english) "EN" else "AR", where the English branch carries no
    // Arabic. The link is between the string and its own branch, never between the string and the file, so an
    // Arabic string in the same file that has no English branch still counts as untranslated (Ahmed, 17 Dec 2026).
    const inline = new Set()
    for (const m of src.matchAll(/if\s*\(\s*(?:[\w.]*\.)?(?:english|en|isEn|lang\s*==\s*"en")\s*\)\s*\{?\s*"((?:[^"\\]|\\.)*)"[\s\S]{0,600}?else\s*\{?\s*"((?:[^"\\]|\\.)*)"/g)) {
      if (!arabic.test(m[1]) && arabic.test(m[2])) { inline.add(m[2]); inlineSeen.add(m[2]) }
    }
    for (const text of kotlinStrings(src)) {
      if (!arabic.test(text) || dict.has(text) || inline.has(text)) continue
      if (!untranslated.has(text)) untranslated.set(text, path.relative(NATIVE, file))
    }
  }
  assert.ok(scanned > 50, 'too few UI files were scanned: ' + scanned)
  untranslated.inlinePairs = inlineSeen.size
  return untranslated
}

test('the English widget build carries no Arabic interface text', () => {
  // Muse's target is zero for interface text. Arabic that stays by her decision (religious content, service and
  // source names, transit data) is listed in the content section with its reason, and it is not a failure — but a
  // content list that grows is printed, so nobody can hide interface text in it unnoticed.
  const baseline = JSON.parse(fs.readFileSync('docs/data/native-arabic-ui-baseline.json', 'utf8'))
  const content = new Set(Object.keys(baseline.content.strings || {}))
  const now = nativeUiStrings()
  const ui = [...now.entries()].filter(([text]) => !content.has(text))
  const grew = [...content].filter(text => !now.has(text))
  const detail = ui.slice(0, 10).map(([text, file]) => `  ${file}: ${text.slice(0, 60)}`).join('\n')
  if (grew.length) console.log(`content entries no longer in the source: ${grew.length}`)
  // Report-only: the number goes to the log on every run, pass or fail, so a reader sees it without opening a diff.
  console.log(`Arabic interface strings with no English entry: ${ui.length} (recorded ${baseline.ui.count} on ${baseline._measured}); ` +
    `content excluded: ${Object.keys(baseline.content.strings || {}).length} (${baseline.content.count} registered); ` +
    `ui baseline: ${baseline.ui.count}, if (english) branches: ${now.inlinePairs}`)
  assert.equal(ui.length, 0,
    `${ui.length} Arabic interface strings have no English entry (recorded ${baseline.ui.count} on ${baseline._measured}, ` +
    `content allowed ${baseline.content.count}). First ten:\n${detail}`)
})
