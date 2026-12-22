import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { contrast, parseHex } from '../src/utils/nameColor.js'

// 16 December 2026, item 17 of the dashboard review: slate-400 as body text on a white card is 2.38:1, under the 4.5:1
// floor. The 119 hits in the report were `dark:text-slate-400` on the night surface (7.60:1) and pass; the ones that
// mattered were the light-surface ones, which became slate-600 (7.03:1). This keeps the last one from coming back:
// 21 December, src/admin/AdminSuggestions.jsx:191 still painted the raised-by name in slate-400 on white.
const SLATE_400 = '#94a3b8'
const SLATE_600 = '#475569'
const WHITE = '#ffffff'
const NIGHT_2 = '#141a1c'

test('the numbers behind the rule: slate-400 fails on white, slate-600 clears it, slate-400 is fine on the night surface', () => {
  const onWhite = contrast(parseHex(SLATE_400), parseHex(WHITE))
  assert.ok(onWhite < 4.5, `slate-400 on white is ${onWhite.toFixed(2)}:1 and must stay below AA, or this test proves nothing`)
  const fixed = contrast(parseHex(SLATE_600), parseHex(WHITE))
  assert.ok(fixed >= 4.5, `slate-600 on white is ${fixed.toFixed(2)}:1`)
  const night = contrast(parseHex(SLATE_400), parseHex(NIGHT_2))
  assert.ok(night >= 4.5, `slate-400 on night-2 is ${night.toFixed(2)}:1, so the dark variant is not a defect`)
})

// Two lines keep slate-400 on purpose, each for a measured reason. An entry that no longer matches a line fails the
// test, so the list cannot rot into a place where new offenders hide.
// Keyed by the file and the line's own content, not by a line number: an allowlisted line that moves is the same line,
// and a line number in a test turns every unrelated edit above it into a red build (22 Dec 2026: the gate loading line
// moved from Admin.jsx:872 to :882 with its content unchanged).
const ALLOWED = [
  { file: 'src/admin/AdminGuide.jsx', contains: 'aria-hidden="true" className="text-slate-400">·', why: 'aria-hidden separator dot between chips: decoration, not text' },
  { file: 'src/Admin.jsx', contains: 'if(loading)return shell(', why: 'the loading line inside the always-dark gate shell, painted #8FA8AC by dashboard.css at 6.08:1 on night-2' },
]

test('no admin screen paints body text in slate-400 without the night variant beside it', () => {
  const files = fs.readdirSync(new URL('../src/admin', import.meta.url)).filter(f => f.endsWith('.jsx')).map(f => 'src/admin/' + f).concat(['src/Admin.jsx'])
  const offenders = []
  const seen = new Set()
  for (const file of files) {
    const lines = fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8').split('\n')
    lines.forEach((line, i) => {
      // the class is used as text, not as a border, fill or icon colour
      if (!/className=[^>]*\btext-slate-400\b/.test(line)) return
      if (/dark:text-slate-400/.test(line) || /dark:disabled:text-slate-400/.test(line)) return
      // the always-dark gate keeps slate-400 by design: dashboard.css overrides it to #8FA8AC (6.08:1 on night-2)
      if (/rf-admin-gate/.test(line)) return
      const where = `${file}:${i + 1}`
      const allowed = ALLOWED.find(a => a.file === file && line.includes(a.contains))
      if (allowed) { seen.add(allowed); return }
      offenders.push(where)
    })
  }
  assert.deepEqual(offenders, [], 'light-surface slate-400 text: ' + offenders.join(', '))
  const stale = ALLOWED.filter(a => !seen.has(a)).map(a => `${a.file} (${a.contains})`)
  assert.deepEqual(stale, [], 'allowlisted lines that no longer exist: ' + stale.join(', '))
})
