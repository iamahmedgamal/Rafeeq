import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { egyptHijri, hijriHomeLabel } from '../src/utils/hijriEgypt.js'
import { hijriForDay } from '../src/utils/dailyEvents.js'

// جدول دار الإفتاء بينتهي عند 29 جمادى الآخرة 1448 = 9 ديسمبر 2026. اليوم اللي بعده ما ينفعش يرجع فاضي:
// تاريخ بيختفي أسوأ من تاريخ معلّم إنه تقدير.
const announced = (hm, start, hy = 1448) => ({
  hy, hm, start, sourceKind: 'announced',
  source: 'https://www.dar-alifta.org/', confirmedBy: 'watcher', confirmedAt: '2026-11-11T18:00:00Z'
})
const rows = [announced(6, '2026-11-11')]

test('يوم بعد آخر صف في الجدول بيرجع تاريخ معلّم تقدير، مش null', () => {
  const last = egyptHijri('2026-12-09', rows)
  assert.equal(last.day, 29, 'آخر يوم في الجدول لسه 29 جمادى الآخرة')
  const after = egyptHijri('2026-12-10', rows)
  assert.ok(after, 'اليوم اللي بعد الجدول مش فاضي')
  assert.equal(after.estimated, true, 'التاريخ معلّم إنه تقدير')
  assert.equal(after.resolved, false, 'ومش بيتعامل كبيان')
  assert.equal(after.day, 1, 'أول رجب حسب التقويم الحسابي')
  assert.equal(after.month, 7)
  assert.equal(after.year, 1448)
})

test('التقدير بيطابق التقويم الحسابي (أم القرى) اللي الودجت بيرجع له', () => {
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric', timeZone: 'UTC' })
  for (const key of ['2026-12-10', '2026-12-11', '2027-01-05']) {
    const parts = fmt.formatToParts(new Date(`${key}T12:00:00Z`))
    const num = type => Number((parts.find(p => p.type === type) || {}).value)
    const e = egyptHijri(key, rows)
    assert.deepEqual(
      { day: e.day, month: e.month, year: e.year },
      { day: num('day'), month: num('month'), year: num('year') },
      `${key}: التقدير مش زي التقويم الحسابي`
    )
  }
})

test('اليوم اللي جوه الجدول لسه بيتقرأ من البيان، مش تقدير', () => {
  const e = egyptHijri('2026-11-20', rows)
  assert.equal(e.estimated, undefined, 'مش تقدير')
  assert.equal(e.resolved, true, 'وعشر أيام بعد بداية الشهر معروفة')
  assert.equal(e.day, 10)
})

test('أحداث اليوم بتشيل التاريخ المقدّر بعلامته بدل ما تسيبه فاضي', () => {
  const today = hijriForDay('2026-12-09', { egypt: true })
  const after = hijriForDay('2026-12-10', { egypt: true })
  assert.match(today.date, /^\d{1,2}-\d{1,2}-\d{4}$/, 'تاريخ النهاردة موجود')
  assert.match(after.date, /^\d{1,2}-\d{1,2}-\d{4}$/, 'وتاريخ بكرة موجود كمان، مش فاضي')
  assert.equal(after.estimated, !after.resolved, 'التقدير معلّم، وما بيتعاملش كبيان')
  if (after.estimated) assert.equal(after.resolved, false, 'اليوم المقدّر مش محسوب بيان')
})

test('سطر الهجري في الرئيسية بيعلّم التقدير، واليوم المعلن بيفضل من غير علامة', () => {
  const estimatedDay = egyptHijri('2026-12-10', rows)
  const announcedDay = egyptHijri('2026-11-20', rows)
  assert.equal(hijriHomeLabel('1 رجب 1448', estimatedDay.estimated), '1 رجب 1448 (تقدير)', 'التقدير مكتوب على نفس السطر')
  assert.equal(hijriHomeLabel('10 جمادى الآخرة 1448', announcedDay.estimated), '10 جمادى الآخرة 1448', 'اليوم المعلن من غير علامة')
  assert.equal(hijriHomeLabel('', estimatedDay.estimated), '—', 'من غير تاريخ الصف بيفضل موجود، مش بيقفل')
})

test('الرئيسية بتستخدم نفس السطر المعلّم، مش سطر تاني', () => {
  const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  assert.match(home, /hijriLineForDay\(\{ dateKey: todayKey, calendarDay: todayCalendarDay, snapshot: pt \}\)/, 'السطر اللي بيترسم بيقرا نفس الجدول')
  assert.match(home, /hijriHomeLabel\(hijriWords\(new Date\(\),homeZone\),false\)/, 'وأول تشغيل قبل أي جدول لسه على تقويم الجهاز')
  assert.match(home, /data-testid="home-hijri-date"[^>]*min-h-\[18px\]/, 'والارتفاع ثابت عشان مفيش قفزة في التخطيط')
})
