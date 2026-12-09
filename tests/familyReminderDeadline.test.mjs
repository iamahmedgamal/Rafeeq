import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const family = fs.readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')

test('a free member is told the day the extra reminders stop', () => {
  assert.match(family, /const paidDeadline=expiresAt\?Date\.parse\(expiresAt\)\+policy\.reminderGraceDays\*86400000:legacyGrace/)
  assert.match(family, /!famPro&&paidDeadline>0/, 'the notice renders for a free member inside the grace window')
  assert.match(family, /التذكيرات الإضافية هتتوقف في/)
  assert.match(family, /arDateTime\(paidDeadline\)/, 'the notice names the deadline itself, not a generic line')
  assert.match(family, /الفترة الانتقالية خلصت/, 'and says so once the window has passed')
})
