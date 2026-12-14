// 10 ديسمبر 2026: شريط تقدم الصلاة في الرئيسية كان ارتفاعه المحسوب 0px — مش باين خالص.
// السبب: .rf-prayer-body كان بارتفاع ثابت 134px، فلما سطر الصيام خد سطرين المحتوى بقى 138px،
// والـflex column قصّر الشريط (h-1 من غير shrink-0) لحد 0. التصليح: min-height بدل height،
// والشريط shrink-0. الاختبار ده بيحرس الاتنين لأن العيب بيرجع في صمت: مفيش خطأ، الشريط بيختفي بس.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const home = readFileSync(new URL('../src/components/PrayerCardFace.jsx', import.meta.url), 'utf8')
const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')

const bar = (() => {
  const at = home.indexOf('role="progressbar"')
  assert.ok(at > 0, 'the prayer card still has a progress bar')
  return home.slice(at, home.indexOf('</div>', at))
})()

test('the prayer progress bar cannot be shrunk to nothing by the card column', () => {
  assert.match(bar, /shrink-0/, 'the bar refuses to shrink')
  assert.match(bar, /h-\[4px\]/, 'the bar keeps its 4px track')
  assert.match(bar, /w-full/, 'the bar spans the card')
  assert.match(bar, /overflow-hidden/, 'the fill is clipped to the track')
})

test('the prayer card grows instead of crushing its children', () => {
  const rule = css.match(/\.rf-prayer-body \{[^}]*\}/)
  assert.ok(rule, '.rf-prayer-body is in the stylesheet')
  assert.match(rule[0], /min-height: 148px/, 'the designed 148dp is a floor, not a cap')
  assert.ok(!/(^|[^-])height: 148px/.test(rule[0]), 'a fixed height is what collapsed the bar')
})
