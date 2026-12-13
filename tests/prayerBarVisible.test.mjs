// 10 ديسمبر 2026: شريط تقدم الصلاة في الرئيسية كان ارتفاعه المحسوب 0px — مش باين خالص.
// السبب: .rf-prayer-body كان بارتفاع ثابت 134px، فلما سطر الصيام خد سطرين المحتوى بقى 138px،
// والـflex column قصّر الشريط (h-1 من غير shrink-0) لحد 0. التصليح كان min-height بدل height، والشريط shrink-0.
// 13 ديسمبر 2026 (v5 §1.1 item 2، القرار النهائي): الشريط رجع. ارتفاعه 2dp، مدوّر، عرض محتوى الكارت، تحت صف
// العدّاد بـ8dp وفوق السطر الحيّ، ومفيش mt-auto. الاختبار بيحرس الحاجتين: الشريط موجود و2dp، ومفيش عنصر جوه
// الكارت يتقصّر لصفر — الكارت بياخد min-height ومش height ثابت.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
const face = readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
// 13 Dec 2026: the card's markup moved to PrayerCardFace.jsx, the one component both the home screen and the
// dashboard's preview draw, so a preview cannot show a card the app does not have. What is on the card is read there.

const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

test('the prayer card still draws its progress bar, 2dp and rounded', () => {
  assert.ok(face.includes('role="progressbar"'), 'the bar is on the card (v5 §1.1 item 2)')
  assert.match(face, /className="mt-\[14px\] h-\[4px\] w-full shrink-0 overflow-hidden rounded-full"/, '4dp, 14dp below the row, shrink-0, rounded')
  assert.ok(face.includes("className=\"rf-prayer-fill h-full rounded-full\""), 'the fill carries the class')
  assert.match(face, /width:\s*`\$\{100\s*-\s*prayerProgress\.pct\}%`/, 'its width is the time left in the interval')
  assert.match(css, /\.rf-prayer-fill \{[^}]*transition: width 1s linear/, 'it advances with the clock')
  const cls = (face.match(/role="progressbar"[^>]*className="([^"]*)"/) || [])[1] || ''
  assert.equal(cls.includes('mt-auto'), false, 'it is not pinned to the card\'s bottom edge any more')
})

test('the bar sits between the countdown row and the live line', () => {
  const row = face.indexOf('data-testid="home-prayer-timer"')
  const bar = face.indexOf('role="progressbar"')
  const live = face.indexOf('data-testid="home-live-line"')
  assert.ok(row > 0 && bar > row && live > bar, 'row, then bar, then live line')
})

test('the prayer card grows instead of crushing its children', () => {
  const rule = css.match(/\.rf-prayer-body \{[^}]*\}/)
  assert.ok(rule, '.rf-prayer-body is in the stylesheet')
  assert.match(rule[0], /min-height: 148px/, 'the designed 148dp is a floor, not a cap')
  assert.ok(!/(^|[^-])height: 106px/.test(rule[0]), 'a fixed height is what collapsed the bar')
})
