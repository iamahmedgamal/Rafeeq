import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/EnrDatedSamples.jsx', import.meta.url), 'utf8')

test('the dated train sample says what it is and where to book now', () => {
  assert.match(src, /أسعار قطارات من موقع الحجز \{sampleLabel\(dates\)\}/, 'the title names the sample and its dates')
  assert.match(src, /return `من \$\{days\} \$\{months\} \$\{years\}`/, 'both days share one month name, and the year is printed with it')
  assert.match(src, /مفيش جدول حالي هنا\. <a href=\{BOOKING_URL\}/, 'the booking line is one line carrying its link')
  assert.match(src, /BOOKING_URL='https:\/\/obs\.enr\.gov\.eg\/o-city\/obs\/enr\/railway\/en\/booktickets'/)
  assert.match(src, /href=\{BOOKING_URL\}/, 'the button goes to the official booking page')
  assert.equal(/مواعيد وأسعار بعينات مؤرخة من الحجز الرسمي/.test(src), false, 'the old vague title is gone')
})

test('class codes and train types are written in Arabic on the screen, not left raw', () => {
  for (const line of ["'AC 1':'تكييف درجة أولى'", "'AC 2':'تكييف درجة تانية'", "'GA 2':'درجة تانية عادية'", "'AC 3':'تكييف درجة تالتة'", "'PRIMUM':'بريميوم VIP'"]) {
    assert.ok(src.includes(line), `maps ${line}`)
  }
  assert.match(src, /CLASS_AR\[label\]\|\|label/, 'the fare line goes through the map')
  assert.match(src, /'TALGO':'تالجو'/)
  assert.match(src, /typeByNo\.get\(row\.no\)/, 'a known train type is shown beside its number')
})

test('station names use the app spelling, not the read spelling', () => {
  for (const line of ["'القاهره':'القاهرة'", "'الاسكندريه':'الإسكندرية'", "'المنصوره':'المنصورة'"]) {
    assert.ok(src.includes(line), `maps ${line}`)
  }
  assert.match(src, /placeAr\(evidence\.stations\[s\]\|\|s\)/)
})
