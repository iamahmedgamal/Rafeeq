import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

function files(dir, out = []) {
  for (const e of fs.readdirSync(new URL(`../${dir}`, import.meta.url), { withFileTypes: true })) {
    const p = `${dir}/${e.name}`
    if (e.isDirectory()) files(p, out)
    else if (/\.(jsx|js)$/.test(e.name)) out.push(p)
  }
  return out
}

const SRC = files('src')

// Monday is الاثنين. The hamza forms are the misspelling this file exists to stop, in copy and in data alike.
test('Monday is spelled without a hamza everywhere', () => {
  const bad = []
  for (const f of SRC) {
    const src = read(f)
    src.split('\n').forEach((line, i) => {
      if (/ال[أإ]ثنين/.test(line)) bad.push(`${f}:${i + 1}`)
    })
  }
  assert.deepEqual(bad, [], `hamza on Monday at ${bad.join(', ')}`)
})

// One numeral system on screen: the components render Latin digits only. Quoted source data is normalised
// before it is shown, so no component may carry an Arabic-Indic digit of its own.
test('no component renders an Arabic-Indic digit', () => {
  const bad = []
  // A note is not a screen: lines that are wholly a comment are stripped first, so an example quoted in a
  // comment is not a failure. Only whole comment lines, so a URL earlier on a code line cannot hide a digit.
  const code = src => src.split('\n').filter(l => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n')
  for (const f of SRC.filter(f => f.endsWith('.jsx'))) {
    if (/[\u0660-\u0669\u06F0-\u06F9]/.test(code(read(f)))) bad.push(f)
  }
  assert.deepEqual(bad, [], `Arabic-Indic digits in ${bad.join(', ')}`)
})

// A locale-less formatter follows the phone's language, which is how one card ended up with two numeral
// systems: Arabic-Indic from the device, Latin from the app. Every formatter names its locale.
test('every date and number formatter pins its locale', () => {
  const bad = []
  for (const f of SRC) {
    const src = read(f)
    src.split('\n').forEach((line, i) => {
      if (/\.toLocale(String|DateString|TimeString)\(\s*\)/.test(line)) bad.push(`${f}:${i + 1} no locale`)
      if (/(toLocaleString|NumberFormat)\(\s*['"]ar-EG['"]/.test(line)) bad.push(`${f}:${i + 1} ar-EG without -nu-latn`)
    })
  }
  assert.deepEqual(bad, [], bad.join(', '))
})

test('the home date line and the prayer countdown both produce Latin digits', () => {
  const home = read('src/components/HomeHub.jsx')
  assert.ok(home.includes('weekdayAr(new Date(),homeZone)'), 'the weekday comes from Intl, not a hand-typed array')
  assert.ok(home.includes('remainingAr('), 'the countdown comes from the shared formatter')
  const fmt = read('src/utils/dateFormat.js')
  assert.ok(fmt.includes("new Intl.DateTimeFormat('ar-EG-u-nu-latn'"), 'the weekday formatter pins Latin digits')
  assert.match(fmt, /return wt\(\"متبقي \{m\} د\", \{m: \(m\)\}\)/, 'the countdown string carries a bare number, so its digits are Latin')
})
