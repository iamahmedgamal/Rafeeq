import assert from 'node:assert/strict'
import test from 'node:test'
import { cairoDay, dailyCardOn } from '../src/utils/dailyCards.js'

// الوعد «بطاقة جديدة كل يوم» بيقف على سؤال واحد: اليوم بيتغيّر إمتى؟ لو اتحسب بـUTC، البطاقة بتتغيّر
// الساعة 2 الفجر بتوقيت القاهرة (و3 في الصيف) — يعني المستخدم بيفتح التطبيق بعد نص الليل ويلاقي بطاقة
// امبارح. التست بيقيس الحيطة من الناحيتين، مش ناحية واحدة.
test('يوم البطاقة بيتغيّر عند نص ليل القاهرة بالظبط، مش عند نص ليل UTC', () => {
  assert.equal(cairoDay(Date.parse('2026-12-09T21:45:00Z')), '2026-12-09', '23:45 القاهرة لسه النهاردة (+2)')
  assert.equal(cairoDay(Date.parse('2026-12-09T22:15:00Z')), '2026-12-10', '00:15 القاهرة بقت بكرة (+2)')
  assert.equal(cairoDay(Date.parse('2026-07-15T20:45:00Z')), '2026-07-15', '23:45 القاهرة لسه النهاردة (+3)')
  assert.equal(cairoDay(Date.parse('2026-07-15T21:15:00Z')), '2026-07-16', '00:15 القاهرة بقت بكرة (+3)')
})

test('بطاقة النهاردة غير بطاقة إمبارح، 30 يوم ورا بعض', () => {
  const dayAt = offset => new Date(Date.UTC(2026, 11, 1) + offset * 86400000).toISOString().slice(0, 10)
  for (let i = 0; i < 30; i += 1) {
    const today = dayAt(i)
    const tomorrow = dayAt(i + 1)
    assert.notEqual(dailyCardOn({}, today).id, dailyCardOn({}, tomorrow).id, `${today} و${tomorrow} طلعت نفس البطاقة`)
  }
})
