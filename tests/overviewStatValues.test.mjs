// fmtNum answers a missing count with a dash, and a dash in a value slot reads as zero. On the first screen staff
// open, four counters printed that dash while their own footnote said the read had not landed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the four headline counters name an unread source instead of printing a dash', () => {
  // 2026-12-09: the first card became «اشتراكات Pro فعّالة» by decision (the four numbers were agreed with the
  // owner); the monthly-active card is no longer on the first screen. The guarantee is the same one: an unread
  // source names its state instead of printing a dash, so the Pro card carries it here.
  // 2026-12-10: the parent's rule for a stat value is a short status word, with the sentence moved to the foot line
  // under the number (the same change r22 made on the ai tab). The guarantee stays: an unread source never prints a
  // dash or a zero, it prints that it is not read yet.
  // 2026-12-11: the Pro count is a usage row again rather than a tile (the parent's call: the owner's numbers stay
  // together). The guarantee is unchanged: an unread read prints «لسه», never a dash and never a zero.
  assert.ok(src.includes("value: proUsersLoaded?proUsersCount:null, text: proUsersLoaded?null:'لسه'"))
  // 2026-12-11: the summary's usersTotal was read and thrown away; it is now the fallback when the collection count
  // has not landed, and the tile still ends in «لسه» rather than a dash.
  // 2026-12-19: an account is a recorded sign-in (Google + password), read from the server summary, and the anonymous
  // sessions are named under the number instead of subtracted from it. The guarantee is the same one: an unread
  // source ends in «لسه», never a dash and never a zero.
  assert.ok(src.includes("fmtNum(summary.usersGoogle + summary.usersPassword)"))
  // 19 Dec 2026: the label is now chosen by the same test as the value - «حسابات مسجّلة» only when the sign-in split was
  // read, «كل السجلات» when the card falls back to the whole record count. The needle follows the element, and the
  // guarantee it protects is unchanged: an unread count still says «لسه».
  const accountsLabel = "label={at(summarySplit && Number.isFinite(summary.usersPassword) ? 'حسابات مسجّلة' : 'كل السجلات')}"
  assert.ok(src.includes(accountsLabel), 'the accounts card is where this test thinks it is')
  const accountsCard = src.slice(src.indexOf(accountsLabel), src.indexOf(accountsLabel) + 700)
  assert.ok(accountsCard.includes("at('لسه')"), 'an unread count still says «لسه»')
  // 2026-12-11: the active-in-30-days tile is gone by the owner's call. `lastSeen >= now-30d` over a nine-day-old
  // collection counted every record (1,235 of 1,236) and read as engagement, so the number was removed rather than
  // relabelled, and the server count behind it was removed with it.
  assert.equal(src.includes('active30'), false)
  // 2026-12-09: the queue counter takes its value from queueCardState(), which is tested by rendering the card
  // (tests/overviewQueueCardRenders.test.mjs). The other three counters are unchanged and still checked here.
  assert.ok(src.includes("value={typeof queueCard.value==='number'?fmtNum(queueCard.value):at(queueCard.value)}"))
})

test('no null is handed to fmtNum in those counters', () => {
  assert.equal(src.includes('fmtNum(d.usersLoaded?act.mau:null)'), false)
  assert.equal(src.includes("fmtNum(uc?.all)"), false)
})
