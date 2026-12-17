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

function nativeUiStrings() {
  assert.ok(fs.existsSync(ROOT), 'the widget source is not beside this repo; the English build cannot be measured')
  const dict = new Set()
  const i18n = path.join(ROOT, 'i18n')
  for (const name of fs.readdirSync(i18n).filter(n => n.endsWith('.kt'))) {
    const src = fs.readFileSync(path.join(i18n, name), 'utf8')
    for (const m of src.matchAll(/"((?:[^"\\]|\\.)*)"\s+to\s+"/g)) dict.add(m[1])
  }
  assert.ok(dict.size > 1000, 'the English dictionary did not parse: ' + dict.size + ' keys')
  const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full) : (e.name.endsWith('.kt') ? [full] : [])
  })
  const untranslated = new Map()
  let scanned = 0
  for (const file of walk(ROOT)) {
    if (!isUi(file)) continue
    scanned += 1
    const src = fs.readFileSync(file, 'utf8')
    for (const m of src.matchAll(/"((?:[^"\\]|\\.)*)"/g)) {
      const text = m[1]
      if (!arabic.test(text) || dict.has(text)) continue
      if (!untranslated.has(text)) untranslated.set(text, path.relative(NATIVE, file))
    }
  }
  assert.ok(scanned > 50, 'too few UI files were scanned: ' + scanned)
  return untranslated
}

test('no Arabic UI string enters the English widget build that was not already counted', () => {
  const baseline = JSON.parse(fs.readFileSync('docs/data/native-arabic-ui-baseline.json', 'utf8'))
  const known = new Set(Object.keys(baseline.strings))
  const now = nativeUiStrings()
  const added = [...now.entries()].filter(([text]) => !known.has(text))
  const gone = [...known].filter(text => !now.has(text))
  const detail = added.slice(0, 12).map(([text, file]) => `${file}: ${text.slice(0, 60)}`).join('\n')
  assert.deepEqual(added, [], `Arabic UI strings with no English entry, added since ${baseline._measured}:\n${detail}`)
  // Progress is reported, never failed: a shorter list means someone translated something.
  assert.ok(now.size <= baseline._count, 'the count grew without a new string, which cannot happen')
  if (gone.length) console.log(`translated since ${baseline._measured}: ${gone.length} (remaining ${now.size})`)
  if (process.env.NATIVE_I18N_STRICT === '1') {
    assert.equal(now.size, 0, `strict mode: ${now.size} Arabic UI strings still have no English entry`)
  }
})
