// fmtNum answers a missing count with a dash, and a dash in a value slot reads as zero. On the first screen staff
// open, four counters printed that dash while their own footnote said the read had not landed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the four headline counters name an unread source instead of printing a dash', () => {
  assert.ok(src.includes("value={d.usersLoaded&&Number.isFinite(act.mau)?fmtNum(act.mau):'لسه ما اتقرأش'}"))
  assert.ok(src.includes("value={Number.isFinite(uc?.all)?fmtNum(uc.all):'لسه ما اتقرأش'}"))
  assert.ok(src.includes("value={Number.isFinite(uc?.active30)?fmtNum(uc.active30):'لسه ما اتقرأش'}"))
  // 2026-12-09: the queue counter takes its value from queueCardState(), which is tested by rendering the card
  // (tests/overviewQueueCardRenders.test.mjs). The other three counters are unchanged and still checked here.
  assert.ok(src.includes("value={typeof queueCard.value==='number'?fmtNum(queueCard.value):queueCard.value}"))
})

test('no null is handed to fmtNum in those counters', () => {
  assert.equal(src.includes('fmtNum(d.usersLoaded?act.mau:null)'), false)
  assert.equal(src.includes("fmtNum(uc?.all)"), false)
  assert.equal(src.includes("fmtNum(uc?.active30)"), false)
})
