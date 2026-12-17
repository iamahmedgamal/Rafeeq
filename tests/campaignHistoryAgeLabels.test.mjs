// The campaign history printed every record's age. A record with no readable stamp, and a stamp later than the
// screen's own clock, both fell through the same branch and read as «أقدم من 999 يوم» - a claim about the world.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/AdminAudience.jsx', import.meta.url), 'utf8')

test('a missing stamp is named, not aged', () => {
  assert.ok(src.includes("if(!date)return adminText(lang,'مفيش تاريخ مسجل')"), 'no date reads as a missing date')
  assert.equal(src.includes('const ago=t=>{const d=days(t);'), false, 'the old formula treated every bad stamp as ancient')
})

test('a stamp later than the clock is named, not aged', () => {
  assert.ok(src.includes("if(age<0)return adminText(lang,'تاريخ لاحق لوقت الشاشة')"))
})

test('a history row with no audience names that state', () => {
  assert.ok(src.includes('x.to?<bdi dir="auto">{x.to}</bdi>:at(\'جمهور غير مسجل\')'))
})
