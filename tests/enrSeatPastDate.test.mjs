import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A past-dated card is a recorded trip whose day has gone. There is nothing to ask the railway for, so the
// check is gone from that card and the card has to say why in words. The link that stays opens today's
// booking page, so its label may not claim the card's date. Codex found the opposite on 38cd259f: one link,
// labelled for the card's date, pointing at today, with no sentence about the date that passed.
const src = readFileSync(new URL('../src/components/EnrSeatCheck.jsx', import.meta.url), 'utf8')
const past = src.slice(src.indexOf('if (cardDatePassed)'), src.indexOf('data-testid="enr-seat-check"'))

test('a past-dated card says the date has passed, with the date, and why the check is gone', () => {
  assert.ok(past.length > 0, 'the past-dated branch is there')
  assert.match(past, /data-testid="enr-seat-past-warning"/)
  assert.match(past, /تاريخ الكارت ده فات/)
  assert.match(past, /arDate\(cardDate\)/, 'the warning names the date that passed')
  assert.match(past, /مفيش مقاعد تتقرا له/)
  assert.match(past, /الفحص اتشال من الكارت/)
})

test('the link on a past-dated card is labelled as today and points at today', () => {
  assert.match(past, /date: today/, 'the href is built on today')
  assert.match(past, /الحجز الرسمي لليوم/, 'the label says today')
  assert.doesNotMatch(past, /الحجز الرسمي للخط والتاريخ ده/, 'the label may not claim the card date')
  assert.doesNotMatch(past, /date: cardDate/, 'nothing in the past branch asks for the dead date')
})

// Changed 9 Dec 2026: the card date reads as words («9 ديسمبر 2026»), so the test asks for arDate, not the
// numeric formatter it used to pin.
test('the card date is printed in words, never in ISO or d/m/yyyy', () => {
  assert.match(src, /import \{ arDate \} from '\.\.\/utils\/dateFormat'/)
  assert.doesNotMatch(past, /\{cardDate\}/, 'the raw ISO date is never printed')
})
