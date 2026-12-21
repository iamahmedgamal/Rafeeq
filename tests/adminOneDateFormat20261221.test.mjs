import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { arDate, arDateTime } from '../src/utils/dateFormat.js'

// Item 15 of the dashboard review: one date shape across the whole panel. The panel already wrote «21 ديسمبر 2026»
// from src/utils/dateFormat.js everywhere except two screens that carried their own Intl formatter - the deletion
// queue (month-long, date only) and the suggestions list (medium date + short time, pinned to Cairo). They agreed with
// the helper by accident, which is not the same as sharing it. Both now call it.
const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')

test('the shared helper writes one shape in both languages', () => {
  assert.equal(arDate('2026-12-21', 'ar'), '21 ديسمبر 2026')
  assert.equal(arDate('2026-12-21', 'en'), '21 December 2026')
  const stamp = arDateTime(new Date('2026-12-21T07:35:00Z'), { timeZone: 'Africa/Cairo', lang: 'ar' })
  assert.match(stamp, /^21 ديسمبر 2026، 9:35 (ص|صباحًا|AM)/, `got ${stamp}`)
})

test('no admin screen keeps a private date formatter', () => {
  const files = fs.readdirSync(new URL('../src/admin', import.meta.url)).filter(f => f.endsWith('.jsx')).map(f => 'src/admin/' + f)
  const offenders = []
  for (const file of files) {
    const src = read(file)
    for (const m of src.matchAll(/new Intl\.DateTimeFormat\(|toLocaleDateString\(|toLocaleString\([^)]*dateStyle/g)) {
      offenders.push(`${file}: ${m[0]}`)
    }
  }
  assert.deepEqual(offenders, [], 'private date formatting: ' + offenders.join(' | '))
})
