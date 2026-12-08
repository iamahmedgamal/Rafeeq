import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { arabicCount, REMINDER_COUNT, DOSE_COUNT, DAY_COUNT, HOUR_COUNT, CHILD_COUNT, MISSION_COUNT, INTERCHANGE_COUNT, COMMENT_COUNT, PAGE_COUNT, SCHEDULE_COUNT, MINUTE_COUNT } from '../src/utils/arabicCount.js'
import { restoreLine } from '../src/utils/userRestore.js'

// A count in Arabic carries the noun with it: 1 and 2 have their own words, 3 to 10 take the plural, 11 and up the
// singular accusative, and the last two digits decide (103 counts like 3, 117 like 17). Printing «2 دوا» or «11 دوا»
// is the tell of a translated app, so every counted noun on a screen goes through the one helper.
//
// Grammar is not speech. Where the dual is the natural form the sentence drops the digit — «كل ساعتين», not «كل 2
// ساعتين» — so a caller that reads as speech passes dropDigitForOneTwo, and a caller printing a value beside other
// values (a badge, a card) keeps it.
const src = name => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8')
const bare = { dropDigitForOneTwo: true }

test('the helper gives each count its own noun', () => {
  const cases = [
    [REMINDER_COUNT, ['تذكير', 'تذكيرين', '3 تذكيرات', '11 تذكيرًا']],
    [DOSE_COUNT, ['جرعة', 'جرعتين', '3 جرعات', '11 جرعة']],
    [DAY_COUNT, ['يوم', 'يومين', '3 أيام', '11 يومًا']],
    [HOUR_COUNT, ['ساعة', 'ساعتين', '3 ساعات', '11 ساعة']],
    [CHILD_COUNT, ['طفل نشط', 'طفلين نشطين', '3 أطفال نشطين', '11 طفلًا نشطًا']],
    [MISSION_COUNT, ['بعثة', 'بعثتين', '3 بعثات', '11 بعثة']],
    [PAGE_COUNT, ['صفحة محفوظة', 'صفحتين محفوظتين', '3 صفحات محفوظة', '11 صفحة محفوظة']],
    [SCHEDULE_COUNT, ['جدول دواء نشط', 'جدولين دواء نشطين', '3 جداول دواء نشطة', '11 جدول دواء نشط']],
  ]
  for (const [forms, want] of cases) {
    assert.deepEqual([1, 2, 3, 11].map(n => arabicCount(n, forms, bare)), want)
  }
})

test('a value printed beside other values keeps its digit', () => {
  assert.equal(arabicCount(2, INTERCHANGE_COUNT), '2 تبديلين')
  assert.equal(arabicCount(2, COMMENT_COUNT), '2 تعليقين')
  assert.equal(arabicCount(2, MINUTE_COUNT), '2 دقيقتين')
  assert.equal(arabicCount(11, MINUTE_COUNT), '11 دقيقة')
})

test('the restore line names the record it brought back, and the dual speaks for itself', () => {
  assert.equal(restoreLine({ meds: 1 }), 'رجّعنا بياناتك من حسابك: دواء واحد.')
  assert.equal(restoreLine({ meds: 2 }), 'رجّعنا بياناتك من حسابك: دواءين.')
  assert.equal(restoreLine({ meds: 3 }), 'رجّعنا بياناتك من حسابك: 3 أدوية.')
  assert.equal(restoreLine({ meds: 11 }), 'رجّعنا بياناتك من حسابك: 11 دواء.')
  assert.equal(restoreLine({ expenses: 40 }), 'رجّعنا بياناتك من حسابك: 40 مصروف.')
})

test('no screen composes a bare number and a singular noun any more', () => {
  const gone = [
    ['components/Family.jsx', ['${n} تذكير', '${m.length} تذكير', '${m.taken} جرعة', '${m.days} أيام', '${m.hrs} ساعات', '${policy.freeChildren} أطفال', '${daysLeft} يوم']],
    ['components/EmbassySelector.jsx', ['${filtered.length} بعثة']],
    ['components/MetroRouteSummary.jsx', ['${route.interchanges.length} تبديل']],
    ['components/Community.jsx', ['${p.commentsCount} تعليق']],
    ['components/Worship.jsx', ['${cachedCount} صفحة']],
    ['components/LifeTimeline.jsx', ['${activeMeds.length} جدول', '${days} يوم']],
    ['components/RouteAnswerCard.jsx', ['${n} دقايق', '${n} دقيقة']],
    ['utils/userRestore.js', ['${count} ${RESTORE_LABELS[collection]}']],
  ]
  for (const [file, patterns] of gone) {
    const text = src(file)
    for (const p of patterns) assert.ok(!text.includes(p), file + ' still prints ' + p)
    assert.ok(text.includes('arabicCount'), file + ' counts through the helper')
  }
})
