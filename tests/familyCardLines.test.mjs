import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// Ahmed, 8 Dec: one member means no avatar at all, more than one means the full name in a chip, and the card
// shows a line only when that line has real data behind it.
const src = readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')

test('a single member is the name alone, with no avatar and no chip', () => {
  assert.match(src, /\{members\.length===1\s*\n\s*\? <p className="text-sm font-extrabold/)
  assert.match(src, /\{members\[0\]\.name\}/)
})

test('more than one member keeps the full name in a chip', () => {
  const chips = src.slice(src.indexOf('members.length===1'), src.indexOf('members.length===1') + 1400)
  assert.match(chips, /members\.map\(m=><button/)
  assert.match(chips, /\{m\.name\}/)
  assert.ok(!/\{m\.name\.charAt|\{m\.name\[0\]|\{m\.name\.slice\(0, ?1\)/.test(src), 'a first letter is not a name')
})

test('the card lines exist and each one is gated on its own data', () => {
  for (const [gate, label] of [['dueDose', 'الجرعة المستحقة'], ['lateVaccine', 'تطعيم متأخر'], ['openFever', 'آخر حرارة'], ['lastLab', 'آخر تحليل']]) {
    assert.ok(src.includes(`{${gate}&&<p>${label}`), `${label} is not gated on ${gate}`)
  }
  assert.ok(!/الخط الزمني الموحد للحرارة والجرعات \(\$\{/.test(src))
})
